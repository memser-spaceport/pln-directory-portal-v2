## Job card pay and clean role facts

Show the source pay on the role row and the job detail pane, and stop printing facts the source did not state (LAB-3515, frontend part of LAB-3412). The row meta adds pay after the location. The pane meta adds pay and the equity note after the work mode. Hide "Unknown" or missing seniority, and leave no empty separator. The posting-age label uses the posted date, else the first-detected date, and never `lastUpdated`. Do not change filters, sorting, new counts, JSON-LD, the API or the design beyond the meta text.
