# Finding B12

[Watch the 1:13 film](https://raedam-front-facing-website.web.app/media/raedam.mp4) · [Read the captions](../public/media/raedam.srt) · [Meet the team](https://raedam-front-facing-website.web.app/#team) · [Media sources](../public/credits.txt)

Omar Waked nearly missed his chemistry final at Portland State University. He spent [30 minutes searching for parking](https://www.pdx.edu/news/cube-program-provides-launchpad-student-entrepreneurs) and [arrived late](https://insideportlandstate.pdx.edu/2021/02/24/portland-state-student-entrepreneur-creates-app-to-make-parking-easier/). The film asks what would have happened if he could have seen an open space before leaving home.

| Time | What happens |
| --- | --- |
| 00:00 | Omar’s first-year chemistry final and the search that inspired Raedam. |
| 00:14 | The [iPhone app](https://raedam-front-facing-website.web.app/media/driver.mp4) shows the nearest garages with an opening. Riverplace has 36 spaces available and a four-minute walk to campus. |
| 00:25 | Level 2 has 11 openings. B12 is next to the stairs. The driver parks, starts a session and walks to class. |
| 00:37 | In the office, [B12](https://theory-parking.web.app/?space=B12) shows a car arriving at 2:14 PM and a session starting a minute later. |
| 00:49 | Four of 30 occupied spaces [need attention](https://raedam-front-facing-website.web.app/media/enforcement.mp4). Fewer routine checks could lower enforcement costs. The [operations dashboard](https://raedam-front-facing-website.web.app/media/admin.mp4) helps staff direct the next driver to Level 3, where 19 spaces are open. |
| 01:03 | After the exam the driver stops the meter. A receipt shows $1.50 for a simulated 45-minute stay. The next driver can use B12. |

ElevenLabs’ Joe narrates the founder’s story. The reenacted visit uses stock footage, iOS Simulator recordings and the browser dashboards. The timing of the actual exam is unknown. The reconstructed applications run independently with sample data. Stopping the meter in the app leaves the office dashboard at its example time.

## Try the sensor lab separately

What if a driver stays only ten minutes? Choose **Quick stop** in the [sensor lab](https://raedam-front-facing-website.web.app/lab/) and require three matching readings. With ideal readings a minute apart, the sensor confirms occupancy in two to three minutes. With five minutes between readings, the third scan comes ten to fifteen minutes after arrival. The driver can leave before the system confirms the visit.

Change the hourly price, stay length, daily visits and share of unseen time that goes unpaid. If the driver pays for the whole visit, slow detection alone costs no fare. The calculator estimates a scenario. It cannot establish actual lost revenue.

[Watch the sensor demonstration](https://raedam-front-facing-website.web.app/media/sensor.mp4) · [Compare sensor accuracy](https://raedam-front-facing-website.web.app/lab/#technical) · [Replay four packets locally](https://github.com/raedamco/Firmware#try-it-without-hardware)
