# Firmware

Waits for someone to wind the egg, runs it back smoothly while filming, rings, and saves the turn.

**It has never run on a real Pi.** `egg/logic.py` has the behaviour and is tested. `egg/hardware.py` talks to the real parts and is where the surprises will be.

## On the Pi

Raspberry Pi OS Lite, 64-bit. Switch on I²C in `sudo raspi-config`.

```sh
sudo apt install python3-picamera2 python3-gpiozero python3-numpy python3-smbus2
cd firmware && python3 -m egg
```

It saves one `.npz` file per picture in `~/pictures`. Copy it to a computer and make the picture there:

```sh
.venv/bin/python -m stitch 20270101-120000.npz breakfast.jpg
```

## First time

Try things one at a time, in this order.

1. **Camera speed.** `rpicam-hello --list-cameras` must list 1536 × 864 at 120 frames a second. Then check that a full turn really saves about 1,440 frames. This is the most likely thing to fail, and it decides whether the Pi Zero is good enough.
2. **Gyro.** Turning the egg to the right, seen from above, must give positive numbers. If not, flip `GYRO_SIGN`.
3. **Motor.** After winding, it must run back the way it came. If not, flip `MOTOR_SIGN`.
4. **Upright.** If the picture is upside down, set `QUARTER_TURNS` to -1.
5. **Lens.** If a full circle doesn't close neatly, adjust `FOCAL`.

All settings are in `egg/config.py`.
