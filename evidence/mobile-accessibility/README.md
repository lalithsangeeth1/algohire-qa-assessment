# Mobile and accessibility audit

- URL: https://automationintesting.online/
- Executed: 2026-12-05T08:24:22.061Z
- Automated verdict: **DO NOT SHIP**
- Visual comparison: **INCONCLUSIVE — no approved visual baseline**
- Scope: read-only home-page smoke, responsive screenshots, axe WCAG A/AA rules, target sizes, landmarks and keyboard focus sampling.
- Limitation: axe covers only part of WCAG. A manual screen-reader and full keyboard journey are still required.

## Breakpoint results

| Viewport | Overflow | LCP ms | CLS | Console errors | HTTP 4xx/5xx | Axe rules | Undersized targets |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| mobile-375 | No | 952 | 0.000 | 0 | 0 | 4 | 8 |
| tablet-768 | No | 1324 | 0.000 | 0 | 0 | 4 | 9 |
| desktop-1440 | No | 560 | 0.000 | 0 | 0 | 3 | 10 |

## Unique axe violations

| Rule | Impact | Viewports | Nodes | Guidance |
| --- | --- | --- | ---: | --- |
| button-name | critical | mobile-375, tablet-768 | 2 | [Buttons must have discernible text](https://dequeuniversity.com/rules/axe/4.14/button-name?application=playwright) |
| color-contrast | serious | mobile-375, tablet-768, desktop-1440 | 12 | [Elements must meet minimum color contrast ratio thresholds](https://dequeuniversity.com/rules/axe/4.14/color-contrast?application=playwright) |
| label | critical | mobile-375, tablet-768, desktop-1440 | 9 | [Form elements must have labels](https://dequeuniversity.com/rules/axe/4.14/label?application=playwright) |
| link-name | serious | mobile-375, tablet-768, desktop-1440 | 9 | [Links must have discernible text](https://dequeuniversity.com/rules/axe/4.14/link-name?application=playwright) |

## Landmark counts

| Viewport | Header | Navigation | Main | Footer | H1 |
| --- | ---: | ---: | ---: | ---: | ---: |
| mobile-375 | 0 | 1 | 0 | 1 | 1 |
| tablet-768 | 0 | 1 | 0 | 1 | 1 |
| desktop-1440 | 0 | 1 | 0 | 1 | 1 |

## Keyboard focus sample

| Tab | Element | Accessible text | Visible indicator detected |
| ---: | --- | --- | --- |
| 1 | a | Shady Meadows B&B | Yes |
| 2 | a | Rooms | Yes |
| 3 | a | Booking | Yes |
| 4 | a | Amenities | Yes |
| 5 | a | Location | Yes |
| 6 | a | Contact | Yes |
| 7 | a | Admin | Yes |
| 8 | a | Book Now | Yes |
| 9 | input (text) | _empty_ | Yes |
| 10 | input (text) | _empty_ | Yes |
| 11 | button (button) | Check Availability | Yes |
| 12 | a | Book now | Yes |
| 13 | a | Book now | Yes |
| 14 | a | Book now | Yes |
| 15 | a | Pigeon | Yes |
| 16 | a | OpenStreetMap | Yes |
| 17 | input (text) | _empty_ | Yes |
| 18 | input (email) | _empty_ | Yes |

## Evidence

- `mobile-375.png`, `tablet-768.png`, `desktop-1440.png`
- `keyboard-focus.png`
- `audit.json` (complete axe nodes, network errors and console errors)
