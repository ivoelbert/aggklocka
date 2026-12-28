"""The egg's behaviour, without any hardware, so it can be tested anywhere."""


class Winder:
    """Watches a hand turn the top and says when it lets go.

    Feed it the turning speed in degrees per second. It returns None, or the angle
    that was wound, once, at the moment of letting go.
    """
    START = 15.0        # faster than this is a hand
    STILL = 4.0         # slower than this is nobody
    LET_GO = 0.35       # seconds of nobody before it runs back
    LEAST = 20.0        # a nudge is not a picture

    def __init__(self):
        self.bias = 0.0
        self.reset()

    def reset(self):
        self.winding, self.angle, self.still, self.last = False, 0.0, 0.0, None

    def update(self, now, rate, standing=True):
        dt = 0.0 if self.last is None else now - self.last
        self.last = now
        if not standing:                    # being carried around, not wound
            self.winding, self.angle, self.still = False, 0.0, 0.0
            return None
        rate -= self.bias
        if not self.winding:
            if abs(rate) < self.START:
                self.bias += rate * min(1.0, dt * 0.5)      # gyros drift, so relearn zero at rest
                return None
            self.winding, self.angle, self.still = True, 0.0, 0.0
        self.angle += rate * dt
        self.still = self.still + dt if abs(rate) < self.STILL else 0.0
        if self.still < self.LET_GO:
            return None
        wound, self.winding = self.angle, False
        return max(-360.0, min(360.0, wound)) if abs(wound) >= self.LEAST else None


def step_times(angle, speed, speed_up, steps_per_turn):
    """When to make each motor step: a gentle start, then perfectly even. No stops."""
    n, per_step = round(abs(angle) / 360 * steps_per_turn), 360 / steps_per_turn
    ramp = speed * speed_up / 2             # degrees covered while speeding up
    for i in range(1, n + 1):
        d = i * per_step
        yield (2 * d * speed_up / speed) ** 0.5 if d < ramp else speed_up + (d - ramp) / speed


HALF_STEPS = [(1, 0, 0, 0), (1, 1, 0, 0), (0, 1, 0, 0), (0, 1, 1, 0), (0, 0, 1, 0), (0, 0, 1, 1), (0, 0, 0, 1), (1, 0, 0, 1)]


def cut_strip(yuv, width, height, rows):
    """The middle rows of a planar YUV420 frame, still as a valid small YUV420 frame."""
    a = (height - rows) // 2 // 2 * 2
    flat = yuv.reshape(-1)
    y0, u0, v0 = 0, width * height, width * height * 5 // 4
    c = width // 2
    import numpy as np
    return np.concatenate([
        flat[y0 + a * width:y0 + (a + rows) * width],
        flat[u0 + a // 2 * c:u0 + (a + rows) // 2 * c],
        flat[v0 + a // 2 * c:v0 + (a + rows) // 2 * c],
    ]).reshape(rows * 3 // 2, width)
