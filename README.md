# Raedam · Parking, space by space

**Omar Waked nearly missed his chemistry final at Portland State University.** He spent 30 minutes looking for parking and arrived late. He started Raedam so the next student could find an open space before driving to campus.

[![Browser checks](https://github.com/raedamco/Front-Facing-Website/actions/workflows/check.yml/badge.svg)](https://github.com/raedamco/Front-Facing-Website/actions/workflows/check.yml)
[**Visit Raedam**](https://raedam-front-facing-website.web.app/) · [Try enforcement](https://theory-parking.web.app/) · [Open operations](https://raedam-internal.web.app/) · [Project wiki](https://github.com/raedamco/Front-Facing-Website/wiki)

[![Finding B12, from choosing a garage to checking the receipt](docs/raedam.gif)](https://raedam-front-facing-website.web.app/media/raedam.mp4)

**[Watch Finding B12](https://raedam-front-facing-website.web.app/media/raedam.mp4)** · [MP4](public/media/raedam.mp4) · [Text walkthrough](docs/tour.md) · [Captions](https://raedam-front-facing-website.web.app/media/raedam.srt)

*Finding B12* reimagines that trip with Raedam. A student heading to a chemistry final checks the app before leaving. Riverplace Garage has 36 open spaces and the shortest walk to campus, just four minutes. The student picks B12 beside the stairs on Level 2.

In the garage office, staff see the sensor report occupancy at 2:14 PM and a paid session start at 2:15. Four of the 30 occupied spaces on that floor need a check. B12 is already accounted for. At checkout, the app shows a $1.50 receipt for a simulated 45-minute parking session.

The film pairs [licensed footage](https://raedam-front-facing-website.web.app/credits.txt) with an iOS Simulator recording of the SwiftUI app and captures of the two browser dashboards. ElevenLabs’ Joe voice narrates. The apps use matching fictional records and run independently.

| | | | |
| :--: | :--: | :--: | :--: |
| [![B12 by the stairs in the driver app](docs/driver.webp)](public/media/driver.mp4) | [![Occupancy across three floors](docs/admin.webp)](public/media/admin.mp4) | [![The paid space on the floor plan](docs/enforcement.webp)](public/media/enforcement.mp4) | [![Sensor demonstration](docs/sensor.webp)](public/media/sensor.mp4) |
| **Park.** Check walking times and open spaces, then find B12. | **Direct.** Level 3 has 19 open spaces. | **Review.** B14 is occupied after its session expires. | **Detect.** Compare ultrasound, light and paired readings. |

## Could a ten-minute visit go unseen?

[![Editable parking stay, scan interval and estimated missed revenue](docs/lab.png)](https://raedam-front-facing-website.web.app/lab/)

**[Try the sensor lab](https://raedam-front-facing-website.web.app/lab/)** · [Work through the math](https://github.com/raedamco/Firmware/blob/master/docs/sensor-model.md) · [Build the Arduino examples](https://github.com/raedamco/Firmware/blob/master/docs/arduino.md)

Choose **Quick stop** in the separate lab. With three consecutive matching readings, a one-minute scan interval confirms a ten-minute stay in two to three minutes under ideal conditions. At five minutes between scans, the third reading would arrive ten to fifteen minutes after arrival. The driver can leave before confirmation.

Change the stay, rate, daily visits and unpaid share to estimate how much revenue the delay could affect. Set the unpaid share to zero if drivers already pay from arrival. The [accuracy experiment](https://raedam-front-facing-website.web.app/lab/#technical) separately models faulty readings, false confirmations and short response deadlines.

## Spend a minute in Riverplace Garage

- Open [space B12](https://theory-parking.web.app/?space=B12). The sensor detected occupancy at 2:14 PM. The driver started a session one minute later.
- Compare [space B14](https://theory-parking.web.app/?space=B14). The session ended 18 minutes ago. Mark it reviewed and watch the queue drop from four to three while the number of occupied spaces stays the same.
- Check [facility operations](https://raedam-internal.web.app/). Look for the two low batteries, inspect A07 and simulate a replacement. Export a CSV to examine all 120 readings.

## The original venture

Portland State documented both [the half-hour search for parking](https://www.pdx.edu/news/cube-program-provides-launchpad-student-entrepreneurs) and [the chemistry final Omar nearly missed](https://insideportlandstate.pdx.edu/2021/02/24/portland-state-student-entrepreneur-creates-app-to-make-parking-easier/). Omar recruited a team of engineers, secured resources and led development through a campus pilot. He brought in co-founder and COO Sean Krivonogoff to coordinate daily work and help create the marketing materials.

[Read Omar’s account](https://raedam-front-facing-website.web.app/#story) · [Portland Inno and university coverage](https://raedam-front-facing-website.web.app/#press) · [Original team and project history](https://github.com/raedamco/Front-Facing-Website/wiki/Origins)

This is a reconstruction of that work. No customer data, payments or citations are involved.

## Explore the code

| Component | Implementation | Start here |
| --- | --- | --- |
| [Sensor firmware](https://github.com/raedamco/Firmware) | Arduino, ESP32, C++, UDP, Node.js | [Follow four echoes](https://github.com/raedamco/Firmware/blob/master/docs/engineering.md) |
| [Driver app](https://github.com/raedamco/Apps) | SwiftUI garage finder, floor plan, local meter and emulator-tested service | [Calculate the cost of a visit](https://github.com/raedamco/Apps/blob/master/Raedam/Raedam/Driver/Visit.swift) |
| [Enforcement](https://github.com/raedamco/Software) | React, TypeScript, SVG floor plan | [Review and occupancy states](https://github.com/raedamco/Software/blob/master/docs/console.md) |
| [Operations](https://github.com/raedamco/Admin-Website) | Browser JavaScript, SVG trends, CSV export | [Read the snapshot](https://github.com/raedamco/Admin-Website/blob/master/docs/operations.md) |
| [This site](public/) | Static HTML, CSS and JavaScript | [Run the tour locally](#run-the-tour-locally) |

## Screenshots

[![Raedam landing page and garage finder walkthrough](docs/landing.jpg)](https://raedam-front-facing-website.web.app/)

[Phone layout](docs/landing-mobile.jpg) · [Floor plan](public/media/enforcement.webp) · [Facility overview](public/media/admin.webp) · [Parking meter](public/media/parked.webp) · [Driver receipt](public/media/receipt.webp)

The sensor tab uses a photograph of a real garage. [Media details](public/credits.txt) include the source and license for the resized Portland panorama.

## Run the tour locally

Use Node.js 24 or newer for development. The published site needs no build, SDK or API key. It serves Geist and Geist Mono locally under their [font](public/geist-license.txt) [licenses](public/mono-license.txt).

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
| Ciera Maiava | Hardware Engineer |
| Dharshanika Selvakumar | Electrical Engineer |
| Miles Breslin | Hardware Engineer |
| Ryan Szto | Mechanical Engineer |
| Austin McKee | Software Engineer |
| Ryan Dean Kirkpatrick | Software Engineer |

[Project history and team roles](https://github.com/raedamco/Front-Facing-Website/wiki/Origins)
