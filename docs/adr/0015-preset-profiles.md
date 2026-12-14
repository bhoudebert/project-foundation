# 0015 Select one named profile within a preset

Status: proposed

## Context

Teams share rules across projects but need different defaults, guidance and skills by audience.

## Decision

Select one optional profile explicitly with `--preset-profile`. Keep language detection independent.
Profiles can customize defaults and pages, append guidance, and add answer and skill policies.
Reject conflicting requirements. Validate every profile before accepting a release.
Record the selected name and effective data only. Refresh must resolve that same name.

## Consequences

Projects can audit offline without recording sibling profiles. Base content remains visible.
A removed profile requires an explicit switch. There is no implicit selection or profile stacking.
