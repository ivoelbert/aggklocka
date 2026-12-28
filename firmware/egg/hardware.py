"""The real parts. NOT YET RUN on a real egg: expect to fix things here first."""
import threading
import time

import numpy as np

from . import config as c
from .logic import HALF_STEPS, cut_strip, step_times


def now():
    """The clock the camera stamps its frames with."""
    return time.clock_gettime(time.CLOCK_BOOTTIME)


class Gyro:
    """MPU-6050, lying flat on the deck."""
    ADDRESS = 0x68

    def __init__(self):
        from smbus2 import SMBus
        self.bus = SMBus(1)
        for register, value in ((0x6B, 0), (0x1A, 3), (0x1B, 0x10), (0x1C, 0)):    # wake, filter, 1000 deg/s, 2 g
            self.bus.write_byte_data(self.ADDRESS, register, value)

    def read(self):
        """Turning speed in degrees per second, and whether the egg stands upright."""
        raw = np.frombuffer(bytes(self.bus.read_i2c_block_data(self.ADDRESS, 0x3B, 14)), ">i2")
        x, y, z = raw[:3] / 16384
        standing = abs(z) > 0.97 and x * x + y * y < 0.03
        return c.GYRO_SIGN * raw[6] / 32.8, bool(standing)


class Motor:
    def __init__(self):
        from gpiozero import OutputDevice
        self.pins = [OutputDevice(p) for p in c.MOTOR_PINS]
        self.phase = 0

    def turn(self, angle):
        """Turn by this many degrees, right is positive. Returns when it is done."""
        direction, start = c.MOTOR_SIGN * (1 if angle > 0 else -1), time.monotonic()
        for at in step_times(angle, c.SPEED, c.SPEED_UP, c.STEPS):
            time.sleep(max(0.0, start + at - time.monotonic()))
            self.phase = (self.phase + direction) % 8
            for pin, on in zip(self.pins, HALF_STEPS[self.phase]):
                pin.value = on
        for pin in self.pins:               # let the hand turn it freely again
            pin.off()


class Camera:
    """Keeps only a thin strip of every frame. Whole frames would not fit in memory."""

    def __init__(self):
        from picamera2 import Picamera2
        w, h = c.SENSOR
        self.cam = Picamera2()
        us = round(1e6 / c.FPS)
        self.cam.configure(self.cam.create_video_configuration(
            main={"size": (w, h), "format": "YUV420"}, sensor={"output_size": (w, h), "bit_depth": 10},
            controls={"FrameDurationLimits": (us, us), "AfMode": 0, "LensPosition": 0.8}, buffer_count=6))
        most = int((360 / c.SPEED + 1.5) * c.FPS)
        self.strips = np.empty((most, c.STRIP * 3 // 2, w), np.uint8)
        self.strips[:] = 0                  # claim the memory now, not in the middle of a picture
        self.times, self.n, self.on = np.zeros(most), 0, False
        self.cam.post_callback = self._keep
        self.cam.start()

    def _keep(self, request):
        if not self.on or self.n >= len(self.strips):
            return
        from picamera2 import MappedArray
        with MappedArray(request, "main") as m:
            self.strips[self.n] = cut_strip(m.array, *c.SENSOR, c.STRIP)
        self.times[self.n] = request.get_metadata()["SensorTimestamp"] / 1e9
        self.n += 1

    def begin(self):
        """Freeze brightness and colour, so the picture has one look from end to end."""
        seen = self.cam.capture_metadata()
        light = seen["ExposureTime"] * seen["AnalogueGain"]
        us = c.SHUTTER * 1e6
        self.cam.set_controls({"AeEnable": False, "AwbEnable": False, "ExposureTime": int(us),
                               "AnalogueGain": float(np.clip(light / us, 1, 16)), "ColourGains": seen["ColourGains"]})
        self.n, self.on = 0, True

    def end(self):
        self.on = False
        self.cam.set_controls({"AeEnable": True, "AwbEnable": True})
        return self.strips[:self.n], self.times[:self.n]


class Sound:
    """A small beeper for now. The real egg gets a real bell."""

    def __init__(self):
        from gpiozero import PWMOutputDevice
        self.out = PWMOutputDevice(c.SOUND_PIN)

    def beep(self, hz, seconds):
        self.out.frequency, self.out.value = hz, 0.5
        time.sleep(seconds)
        self.out.off()

    def tick(self):
        self.beep(3000, 0.002)

    def ding(self):
        self.beep(2093, 0.5)

    def tick_until(self, done):
        def run():
            while not done.wait(0.1):
                self.tick()
        threading.Thread(target=run, daemon=True).start()
