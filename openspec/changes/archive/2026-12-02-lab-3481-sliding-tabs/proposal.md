## Sliding tabs on Events

Build the Events tab rows on the shared `components/common/Tabs` with a new `segmented` variant (LAB-3481). The white indicator slides to the selected tab. Reduced motion stops the slide. Keep the look, the routing and the analytics. Other tab rows in the app are not part of this change.

Note (2026-12-17): develop changed the Events rows before this merged. LAB-3648 added the sliding `ui/PillSwitch` for the view switch and Week | Month. LAB-3576 made Live & upcoming | Past line tabs. The merge keeps the develop code on Events. Only the `common/Tabs` changes stay from this change.
