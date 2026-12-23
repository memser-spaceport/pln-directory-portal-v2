## MODIFIED Requirements

### Requirement: Start and end

"Start Date" and "End Date" SHALL each have a date picker and a time list in 15-minute steps. The start calendar SHALL disable days after the end, and the end calendar days before the start. Past dates SHALL be allowed. On one day, the lists SHALL disable start times at or after the end and end times at or before the start.

A date change SHALL keep the start and end times that the visitor picked, in the create form and the edit form. In the edit form, the stored event's times count as picked. While no start time is picked, a new start date SHALL set the start to 12:00 AM. While no end time is picked, a new end date SHALL set the end to 12:00 AM, or to 23:45 on the start's own day. A reset to the defaults SHALL clear the picked times.

On one day, when a kept end time is at or before the start, the form SHALL show 23:45 as the end and SHALL say "End time changed to 11:45 PM so the event ends after it starts" under the dates. The form SHALL keep the picked end time, and SHALL show it again when the dates or the start time allow it. The start time and the other date SHALL not change. When the start is 23:45, no later end exists: the end SHALL not change, the dates SHALL show "End date must be after start date", and the form SHALL send nothing until the end is after the start.

#### Scenario: Same-day event

- **GIVEN** a start date of Dec 3 and no picked end time
- **WHEN** the visitor picks Dec 3 as the end date
- **THEN** the end time reads 23:45

#### Scenario: A moved event keeps its times

- **GIVEN** the edit form for an event on Dec 25, 4:00 PM to 5:00 PM
- **WHEN** the visitor changes the end date and then the start date to Dec 26
- **THEN** the event reads Dec 26, 4:00 PM to 5:00 PM

#### Scenario: An overnight event passes one day

- **GIVEN** an event from Dec 25, 10:00 PM to Dec 26, 2:00 AM
- **WHEN** the visitor changes the start date to Dec 26
- **THEN** the end time reads 23:45 and the form says "End time changed to 11:45 PM so the event ends after it starts"
- **WHEN** the visitor then changes the end date to Dec 27
- **THEN** the end time reads 2:00 AM again and the note goes away

#### Scenario: No end after a 23:45 start

- **GIVEN** a start of Dec 3, 23:45 and an end of Dec 4, 12:00 AM
- **WHEN** the visitor picks Dec 3 as the end date
- **THEN** the start, the dates and the end time do not change, the form says "End date must be after start date", and the form sends nothing

#### Scenario: End before start is not offered

- **GIVEN** a start of Dec 3, 10:00 and an end date of Dec 3
- **WHEN** the visitor opens the end time list
- **THEN** 10:00 and every earlier time are disabled
