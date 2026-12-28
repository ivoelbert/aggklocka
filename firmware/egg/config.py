"""Everything you may want to change."""
SPEED = 30.0            # degrees per second. A full circle takes 12 seconds. Never stops on the way.
SPEED_UP = 0.35         # seconds to get up to speed

# Camera Module 3, lying on its side, so 1536 is the height of the picture.
SENSOR = (1536, 864)
FPS = 120
SHUTTER = 1 / 500
STRIP = 32              # sensor rows kept from every frame. 4 stacked frames need about 23.
FOCAL = 1183.0          # pixels: 768 / tan(33 degrees). Calibrate with a real full circle.
QUARTER_TURNS = 1       # 1 or -1, whichever makes the picture stand upright

# GPIO numbers, not pin numbers. See hardware/electronics/wiring.md.
MOTOR_PINS = (17, 27, 22, 23)
SOUND_PIN = 24
MOTOR_SIGN = 1          # -1 if it turns the wrong way
STEPS = 4075.7728       # half steps per turn of a 28BYJ-48, gearbox included
GYRO_SIGN = -1          # makes "to the right, seen from above" positive

PICTURES = "~/pictures"
