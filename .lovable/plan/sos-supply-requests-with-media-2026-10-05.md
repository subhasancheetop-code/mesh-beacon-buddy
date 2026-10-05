# SOS supply requests with media

## What will be added
- Add a **Request supplies** area in SOS where a user enters an item, total quantity, location/details, and optional photo or video.
- Show active requests as shared cards with media, requester details, and a clear progress bar such as **30 of 50 supplied · 20 left**.
- Let nearby users enter how many units they can give; update the shared total without exceeding the requested amount.
- Keep requests and pledges visible to nearby users through the existing cloud sync and refresh them live.

## Data and safety
- Add cloud records for supply requests and individual pledges, with validation, access rules, explicit grants, and live updates.
- Store attached photos/videos in a dedicated public emergency-media bucket with file type and size limits.
- Keep text requests usable without a connection. Media waits on the device until connectivity returns, then uploads with the request.
- Use separate pledge records rather than allowing arbitrary edits to totals, so progress is calculated consistently.

## Interface details
- Accept images and short videos, show a preview, and allow removal before submission.
- Validate required item and quantity fields without clearing the form.
- Disable pledging when fulfilled and show the remaining quantity beside the progress bar.
- Preserve the existing RAVEN SOS visual style and mobile layout.

## Technical details
- Extend the existing outbox and cloud synchronization flow for supply requests and pledges.
- Add a focused SOS supply-request component and shared request types/helpers.
- Verify creation, offline pending state, contribution progress, fulfilled state, mobile layout, and current build status.
