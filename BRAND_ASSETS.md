# Brand assets

Official brand files for the services Lume connects to, kept in `assets/brand/` and drawn by
`src/components/display/BrandIcon.tsx`. A mark is never redrawn, recoloured or cropped. Guideline
pages were read on 8 December 2026; check them again before a release, since each brand may change
its rules.

| Brand | Status | File in the app |
| --- | --- | --- |
| Strava | In use | `assets/brand/strava/api_logo_cptblWith_strava_stack_orange.svg` |
| WHOOP | Parked: the download means accepting WHOOP's terms | none |
| Apple Health | Parked: needs Apple's artwork licence and a HealthKit-enabled app | none |

## Strava

- Guidelines: https://developers.strava.com/guidelines/ (Strava API Brand Guidelines, revised 29 September 2025).
- Use inside a third party app: allowed. The "Powered by Strava" and "Compatible with Strava" logos may
  be shown on websites, apps and distributable media by apps that follow the guidelines, and the
  "Connect with Strava" button may be used for OAuth.
- Rules:
  - Never modify, alter or animate a Strava logo.
  - Never use any part of a Strava logo as the app's own icon.
  - A Strava logo must sit apart from Lume's own name and logo, must not be more prominent than them,
    and must not suggest that Strava built or sponsors the app.
  - Interoperability wording is "Powered by Strava" or "Compatible with Strava". A link back to Strava
    data reads "View on Strava".
  - The Connect with Strava button is 48 px high at 1x and must link to Strava's OAuth authorise URL.
  - The page gives no clear space or minimum size rule for the logos.
  - Strava publishes no stand-alone square logo or icon, only these wordmarks and the button.
- Official files:
  - https://developers.strava.com/downloads/1.2-Strava-API-Logos.zip (Powered by and Compatible with logos; EPS, SVG, PNG)
  - https://developers.strava.com/downloads/1.1-Connect-with-Strava-Buttons.zip (Connect with Strava buttons; SVG, PNG, EPS)
- File in the repo:
  - `assets/brand/strava/api_logo_cptblWith_strava_stack_orange.svg`, 176 by 60, unchanged from
    `1.2-Strava-API-Logos/Compatible with Strava/cptblWith_strava_orange/` in the logos zip downloaded
    on 8 December 2026. SHA-256 `8010e11ff3ad655368f7576e6f49b32005c24677daecd9aa4caf7e4b44e058cc`.
  - `assets/brand/strava/btn_strava_connect_with_orange.svg`, 237 by 48, unchanged from `1.1 Connect with Strava Buttons/Connect with Strava Orange/` in https://developers.strava.com/downloads/1.1-Connect-with-Strava-Buttons.zip, a public download with no login and no terms page, downloaded on 11 December 2026. SHA-256 `cc5b78798ae02919cfde7c2d9f66a9298e51d2c0bb3e9523c9d9b1aec8a63857`. Rule: the button is 48 px high at 1x, is never altered, and must link to Strava's OAuth authorise URL; it is the Strava card's connect control on Connected apps, drawn 237 by 48 pt.
  - `assets/brand/strava/api_logo_pwrdBy_strava_horiz_orange.svg`, 365 by 37, unchanged from `1.2-Strava-API-Logos/Powered by Strava/pwrdBy_strava_orange/` in https://developers.strava.com/downloads/1.2-Strava-API-Logos.zip, a public download with no login and no terms page, downloaded on 11 December 2026. SHA-256 `888fdbc996942fe2420bf10c8d47612585e522fd3ebed0043c43487f87d43287`. Rule: the logo is used unchanged and unstretched; Strava's page gives no minimum size, so gym history draws it 16 pt high (about 158 pt wide), no more prominent than the row's own text.
  - Licence: no separate licence is published. The guidelines page says use is under the Strava API
    Agreement and these guidelines, and that "The Strava name and logos are all protected by applicable
    trademark, copyright and other intellectual property laws."
- Where they show: the Compatible with Strava logo and the Connect with Strava button on the Strava card
  on Connected apps (`src/app/profile/integrations.tsx`); the Powered by Strava logo on a session imported
  from Strava in gym history (`src/app/gym/history.tsx`), with the accessibility label "Powered by Strava".

## WHOOP (parked)

- Guidelines: https://developer.whoop.com/docs/developing/design-guidelines/
- Use inside a third party app: not confirmed. The page only says its design guide "contains guidance
  for logo use, typefaces, colors, recommendations, and more"; the rules themselves are in the PDF.
- Official files, as linked on that page:
  - Logos: https://developer.whoop.com/assets/files/WHOOP%20-%20Logos-771dd7bce35d93f93653f2ae3225916a.zip
  - Brand and design guidelines PDF: https://developer.whoop.com/assets/files/WHOOP%20-%20Brand%20&%20Design%20Guidelines-bdea3554e94b4ea09e68695b1e8dc8e7.pdf
- Why parked: the page says "By downloading any files from this page, you agree to the WHOOP Privacy
  Principles & Terms of Use" (https://www.whoop.com/privacy/whoop-privacy-principles/ and
  https://www.whoop.com/termsofuse/). Accepting terms is the owner's decision, so no WHOOP file is in
  the repo and the guidelines PDF was not used. See OWNER_CHECKS_phase4.md.
- Until then: `BrandIcon` renders nothing for WHOOP, and Connected apps keeps the design's drawn glyph.

## Apple Health (parked)

- Guidelines: https://developer.apple.com/health-fitness/works-with-apple-health/ and the HealthKit
  Human Interface Guidelines at https://developer.apple.com/design/human-interface-guidelines/healthkit
  (the second page did not load as text for the loop).
- Use inside a third party app: allowed for HealthKit-enabled apps only. "You can use the Apple Health
  app icon in your app user interface for HealthKit-enabled apps." The Works with Apple Health badge is
  for communicating a HealthKit-enabled app's compatibility on websites, emails and other promotions.
- Rules:
  - Use needs Apple's Developer Artwork License Agreement for Works with Apple Health (accepted with an
    Agree button) and Apple Developer Program membership.
  - Do not alter, animate, rotate, tilt or add effects to the badge, and do not translate it or create
    any graphic to represent the Apple Health app.
  - Badge minimum height is 30 pixels on screen, with clear space of one quarter of its height.
  - Wording: "the Apple Health app" or "the Health app from Apple", then "Health app". Never "Apple
    Health data": Health data belongs to the user.
- Official files: the icon artwork is on the HealthKit Human Interface Guidelines page and the badge
  artwork on the Works with Apple Health page; neither download link was readable by the loop.
- Why parked: the licence must be accepted by the owner, and the artwork is only for a
  HealthKit-enabled app, which needs HealthKit on the app ID. No Apple artwork is in the repo. See
  OWNER_CHECKS_phase4.md.
- Until then: `BrandIcon` renders nothing for Apple Health. The Apple Health card on Connected apps
  (`src/app/profile/integrations.tsx`) shows the app's neutral link icon, since Apple asks apps not to
  make a graphic that stands for the Health app, and Settings and Goals name Apple Health in words only.
