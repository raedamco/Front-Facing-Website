# Raedam · Parking, space by space

**A sign says the garage has ten open spaces. Which ten?** Raedam set out to answer that question with a sensor above each space, an app for the driver and a floor plan for garage staff.

[![Browser checks](https://github.com/raedamco/Front-Facing-Website/actions/workflows/check.yml/badge.svg)](https://github.com/raedamco/Front-Facing-Website/actions/workflows/check.yml)
[**Visit Raedam**](https://raedam-front-facing-website.web.app/) · [Try enforcement](https://theory-parking.web.app/) · [Open operations](https://raedam-internal.web.app/) · [Project wiki](https://github.com/raedamco/Front-Facing-Website/wiki)

[![The sensor lab, a parking session and a garage review](docs/raedam.gif)](https://raedam-front-facing-website.web.app/media/raedam.mp4)

**[Watch the two-minute product tour](https://raedam-front-facing-website.web.app/media/raedam.mp4)** · [MP4](public/media/raedam.mp4) · [Text walkthrough](docs/tour.md) · [Captions](https://raedam-front-facing-website.web.app/media/raedam.srt)

At 2:18 on Friday, four spaces need a check. B14’s paid hour ended at two. Is the car still there? Follow an attendant from the review queue to the garage floor, then see why marking the space reviewed leaves the occupancy count at 30.

The film combines live-action footage, a [Phantom VIII photograph by Damian B Oh](https://raedam-front-facing-website.web.app/credits.txt) and captures of the rebuilt applications. The demos run independently with fictional parking sessions and sensor readings.

| | | | |
| :--: | :--: | :--: | :--: |
| [![Phantom VIII by Damian B Oh](docs/sensor.webp)](public/media/sensor.mp4) | [![An arrival on iOS](docs/driver.webp)](public/media/driver.mp4) | [![An attendant reviews B14](docs/enforcement.webp)](public/media/enforcement.mp4) | [![Occupancy across three floors](docs/admin.webp)](public/media/admin.mp4) |
| **Detect.** Compare ultrasound, light and paired readings. | **Park.** A driver checks B12 and starts the meter. | **Review.** A nearby session has expired. The car is still there. | **Maintain.** A low battery needs attention on level one. |

## How often should a parking sensor scan?

[![Scan interval, estimated miss rate and response time for a single parking space](docs/lab.png)](https://raedam-front-facing-website.web.app/lab/)

**[Try the sensor lab](https://raedam-front-facing-website.web.app/lab/)** · [Work through the math](https://github.com/raedamco/Firmware/blob/master/docs/sensor-model.md) · [Build the Arduino examples](https://github.com/raedamco/Firmware/blob/master/docs/arduino.md)

A sensor looking for three consecutive readings at 250 ms intervals needs 500–750 ms to confirm a perfect signal. Double the interval and it needs 1–1.5 seconds. Try a 1.5-second stop in the lab, then change the noise level or switch to a light sensor. The calculator separates missed arrivals, false confirmations and missing readings. All rates are estimates under editable assumptions.

## Spend a minute in Riverplace Garage

- Open [space B12](https://theory-parking.web.app/?space=B12). The sensor saw a car at 2:14 PM. The driver started a session one minute later.
- Compare [space B14](https://theory-parking.web.app/?space=B14). The session ended 18 minutes ago. Mark it reviewed and watch the queue drop from four to three while the number of occupied spaces stays the same.
- Check [facility operations](https://raedam-internal.web.app/). Look for the two low batteries, inspect A07 and simulate a replacement. Export a CSV to examine all 120 readings.

## The original venture

Omar Waked recalls missing a chemistry final after spending over an hour looking for parking at Portland State. He recruited a team of engineers, secured resources and led development through a campus pilot. He brought in co-founder and COO Sean Krivonogoff to coordinate daily work and help create the marketing materials.

[Read Omar’s account](https://raedam-front-facing-website.web.app/#story) · [Portland Inno and university coverage](https://raedam-front-facing-website.web.app/#press) · [Original team and project history](https://github.com/raedamco/Front-Facing-Website/wiki/Origins)

This is a reconstruction of that work. No customer data, payments or citations are involved.

## Explore the code

| Component | Implementation | Start here |
| --- | --- | --- |
| [Sensor firmware](https://github.com/raedamco/Firmware) | Arduino, ESP32, C++, UDP, Node.js | [Follow four echoes](https://github.com/raedamco/Firmware/blob/master/docs/engineering.md) |
| [Driver app](https://github.com/raedamco/Apps) | SwiftUI, a local meter and an emulator-tested service | [Calculate the cost of a visit](https://github.com/raedamco/Apps/blob/master/Raedam/Raedam/Driver/Visit.swift) |
| [Enforcement](https://github.com/raedamco/Software) | React, TypeScript, SVG floor plan | [Review and occupancy states](https://github.com/raedamco/Software/blob/master/docs/console.md) |
| [Operations](https://github.com/raedamco/Admin-Website) | Browser JavaScript, SVG trends, CSV export | [Read the snapshot](https://github.com/raedamco/Admin-Website/blob/master/docs/operations.md) |
| [This site](public/) | Static HTML, CSS and JavaScript | [Run the tour locally](#run-the-tour-locally) |

## Screenshots

[![Raedam landing page with B12 marked available](docs/landing.jpg)](https://raedam-front-facing-website.web.app/)

[Phone layout](docs/landing-mobile.jpg) · [Floor plan](public/media/enforcement.webp) · [Facility overview](public/media/admin.webp) · [Driver receipt](public/media/receipt.webp)

## Run the tour locally

Use Node.js 24 or newer for development. The published site needs no build, SDK or API key.

```sh
git clone https://github.com/raedamco/Front-Facing-Website.git
cd Front-Facing-Website
npm ci
npx playwright install chromium
npm run check
npm start
```

Open [localhost on port 4180](http://127.0.0.1:4180). The [tests](tests/site.spec.js) check all five films, screenshot dialogs, shareable links, keyboard controls, mobile layout and focus return. [Provisioning](https://github.com/raedamco/Front-Facing-Website/wiki/Provisioning) covers the other repositories and the boundary between the public sites and local services.

## The original team

| Original team | Role |
| --- | --- |
| Omar Waked | Co-founder & CEO |
| Sean Krivonogoff | Co-founder & COO |
| Aaron Price | Electrical Engineer |
| Anthony Bruno | Electrical Engineer |
| Ciera Maiava | Electrical Engineer |
| Dharshanika Selvakumar | Electrical Engineer |
| Miles Breslin | Hardware Engineer |
| Ryan Szto | Mechanical Engineer |
| Austin McKee | Software Engineer |
| Ryan Dean Kirkpatrick | Software Engineer |

[Project history and team roles](https://github.com/raedamco/Front-Facing-Website/wiki/Origins)

## Credits

[Film, photography and audio credits](public/credits.txt). The Portland panorama is Matt Jones’s photo from the original site. The parking deck is generated artwork. The screen captures show the rebuilt applications. Geist and Geist Mono are self-hosted under their [font](public/geist-license.txt) [licenses](public/mono-license.txt).
