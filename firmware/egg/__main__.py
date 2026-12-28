"""Wind it, let go, get a picture.    python -m egg"""
import threading
import time
from pathlib import Path

import numpy as np

from . import config as c
from .hardware import Camera, Gyro, Motor, Sound, now
from .logic import Winder


def take(wound, gyro, motor, camera, sound, bias):
    """Turn all the way back while filming, and note where the lens pointed."""
    done, log = threading.Event(), []

    def follow():
        while not done.is_set():
            log.append((now(), gyro.read()[0] - bias))
            time.sleep(0.002)

    watcher = threading.Thread(target=follow)
    camera.begin()
    time.sleep(0.05)
    watcher.start()
    sound.tick_until(done)
    motor.turn(-wound)
    strips, times = camera.end()
    done.set()
    watcher.join()
    t, rate = np.array(log).T
    angle = np.concatenate([[0], np.cumsum((rate[1:] + rate[:-1]) / 2 * np.diff(t))])
    # The motor knows how far it went. The gyro only knows how it got there.
    angle *= -wound / angle[-1]
    return strips, times, np.interp(times, t, angle)


def main():
    folder = Path(c.PICTURES).expanduser()
    folder.mkdir(parents=True, exist_ok=True)
    gyro, motor, camera, sound, winder = Gyro(), Motor(), Camera(), Sound(), Winder()
    print("Ready. Wind it and let go.")
    while True:
        rate, standing = gyro.read()
        wound = winder.update(now(), rate, standing)
        if wound:
            strips, times, angle = take(wound, gyro, motor, camera, sound, winder.bias)
            sound.ding()
            file = folder / time.strftime("%Y%m%d-%H%M%S.npz")
            np.savez(file, strips=strips, time=times, angle=angle, focal=c.FOCAL, quarter_turns=c.QUARTER_TURNS)
            print(file)
            winder.reset()
        time.sleep(0.004)


if __name__ == "__main__":
    main()
