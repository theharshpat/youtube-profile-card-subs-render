# YouTube Profile Card Subscriptions Render - Chrome Console Script

Small browser-side script for expanding the **Subscriptions** section of YouTube comment profile cards.

When clicking a user's avatar in a YouTube comment section, YouTube can show a profile-card popup containing information such as:

* channel name and handle
* subscriber count
* activity on the current channel
* public subscription information

On the web client, the UI may render only a small subset of the subscriptions already returned by YouTube's profile-card API.

This script intercepts that existing response and renders **all subscription entries present in the response**.

## What it does

The script listens for requests to:

```text
/youtubei/v1/account/get_profile_card
```

When a profile-card response arrives, it:

1. Reads the response using `Response.clone()` without consuming YouTube's copy.
2. Finds the `sharedSubscriptions` array.
3. Extracts each subscription's:

   * channel name
   * channel ID
   * channel URL
   * avatar
4. Waits for YouTube's normal profile-card popup to render.
5. Replaces the truncated subscription list with every subscription returned by the API.
6. Displays the subscriptions vertically in a scrollable list.
7. Preserves YouTube's normal popup positioning.
8. Uses YouTube's theme colors with a dark-mode-safe fallback.
9. Prints the complete list using `console.table()`.


## How it works

The script hooks both:

```js
window.fetch
```

and:

```js
XMLHttpRequest
```

and watches for:

```text
/youtubei/v1/account/get_profile_card
```

For `fetch`, it clones the response:

```js
response.clone().json()
```

so YouTube can continue consuming the original response normally.

The useful response data has a structure resembling:

```text
profileCard
└── profileCardViewModel
    └── profileInfo
        └── profileInfoViewModel
            └── sharedSubscriptions
                ├── sharedSubscriptionViewModel
                ├── sharedSubscriptionViewModel
                └── ...
```

Each subscription entry contains information such as:

```text
sharedSubscriptionViewModel
├── channelName
└── avatar
    └── avatarViewModel
        ├── image.sources[]
        └── endpoint
            └── innertubeCommand
                └── browseEndpoint.browseId
```

The script converts those objects into ordinary DOM rows after YouTube creates the popup.

## Scope

This is intentionally a small browser debugging/customization script.

It does not:

* fetch private subscriptions
* change a user's privacy settings
* bypass YouTube authentication
* enumerate arbitrary channels independently
* make additional profile-card requests
* modify the request payload
* attempt to circumvent an API-side subscription limit

It renders subscription information that the current YouTube client has already received in the profile-card response.

## Persistence

Running the script from DevTools modifies only the current page's JavaScript environment.

It disappears after:

* refreshing the page
* closing the tab
* restarting the browser

For persistent use, the same script could later be wrapped as a Tampermonkey or Violentmonkey userscript.

## Status

Personal utility / experiment.

YouTube's internal DOM, CSS classes, and `youtubei` response structures are undocumented implementation details and can change at any time.
