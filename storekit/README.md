# StoreKit configuration

`Lume.storekit` lets purchases be tried in the iOS Simulator without App Store
Connect. It holds one subscription group, Lume Pro, with a monthly and an annual
plan, each with a free 7 day introductory offer.

**Local test only.** The prices and the Australian storefront are test values.
The file is never uploaded to Apple, and customers never see it. The real
products, prices and offers live in App Store Connect.

## Select it in Xcode

1. Open `ios/Lume.xcworkspace`.
2. In the Project navigator, choose File > Add Files to "Lume" and pick
   `storekit/Lume.storekit`. Untick "Copy items" and leave every target unticked.
3. Choose Product > Scheme > Edit Scheme, then Run, then the Options tab.
4. Set StoreKit Configuration to `Lume.storekit`, then close the window.
5. Run from Xcode (Cmd+R). Xcode applies the file to runs it starts itself, so a
   build started with `expo run:ios` does not use it.

`ios/` is generated and git ignored, so select the file again after a clean
prebuild. To go back to the App Store sandbox, set StoreKit Configuration to None.

## RevenueCat sandbox

- The product identifiers in the RevenueCat sandbox offering must match the ones
  in this file, or the paywall has no plans to show.
- RevenueCat needs Xcode's test certificate to accept these purchases. Open
  `Lume.storekit` in Xcode and choose Editor > Save Public Certificate, then
  upload it in RevenueCat under Project Settings > Apps > (the sandbox app) >
  StoreKit testing framework. Save the certificate outside the repo.

## Changing it

`src/__tests__/storekit/storekitConfig.test.ts` fails if a product identifier or
the 7 day introductory offer changes. Xcode may reformat the file when it saves.
