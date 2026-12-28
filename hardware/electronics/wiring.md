# Wiring

Everything is on the turning half. Test on the table first, with the shell off.

| From | To | Note |
|---|---|---|
| Battery | PowerBoost battery socket | **Check plus and minus.** Plugs are not standard |
| PowerBoost 5V | Pi pin 2 (5V) and motor board + | |
| PowerBoost GND | Pi pin 6 (GND) and motor board − | All grounds joined |
| Pi pin 11 (GPIO17) | motor board IN1 | |
| Pi pin 13 (GPIO27) | motor board IN2 | |
| Pi pin 15 (GPIO22) | motor board IN3 | |
| Pi pin 16 (GPIO23) | motor board IN4 | |
| Pi pin 1 (3.3V) | gyro VCC | |
| Pi pin 9 (GND) | gyro GND | |
| Pi pin 3 (GPIO2) | gyro SDA | |
| Pi pin 5 (GPIO3) | gyro SCL | |
| Pi pin 18 (GPIO24) | beeper + | |
| Pi pin 14 (GND) | beeper − | |
| Pi camera socket | camera | Contacts face the board. Power off first |

```
 battery ── PowerBoost ──5V──┬── Pi Zero 2 W ──┬── camera
                             │                 ├── gyro (I²C)
                             │                 ├── beeper
                             └── motor board ◄─┘
                                    │
                                  motor
```

## Be careful

- Don't plug USB power into the Pi while the PowerBoost feeds it. Charge through the PowerBoost.
- Never bend, pierce or squash the battery, and don't leave it charging alone.
- Switch the PowerBoost off with a switch between its EN pin and GND.
