---
name: Aegis Visual Language
colors:
  surface: '#f8f9ff'
  surface-dim: '#cbdbf5'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e5eeff'
  surface-container-high: '#dce9ff'
  surface-container-highest: '#d3e4fe'
  on-surface: '#0b1c30'
  on-surface-variant: '#43474d'
  inverse-surface: '#213145'
  inverse-on-surface: '#eaf1ff'
  outline: '#74777e'
  outline-variant: '#c4c6ce'
  surface-tint: '#49607e'
  primary: '#000f22'
  on-primary: '#ffffff'
  primary-container: '#0a2540'
  on-primary-container: '#768dad'
  inverse-primary: '#b0c8eb'
  secondary: '#006c49'
  on-secondary: '#ffffff'
  secondary-container: '#6cf8bb'
  on-secondary-container: '#00714d'
  tertiary: '#190c00'
  on-tertiary: '#ffffff'
  tertiary-container: '#361f00'
  on-tertiary-container: '#c27c00'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#d2e4ff'
  primary-fixed-dim: '#b0c8eb'
  on-primary-fixed: '#001c37'
  on-primary-fixed-variant: '#314865'
  secondary-fixed: '#6ffbbe'
  secondary-fixed-dim: '#4edea3'
  on-secondary-fixed: '#002113'
  on-secondary-fixed-variant: '#005236'
  tertiary-fixed: '#ffddb8'
  tertiary-fixed-dim: '#ffb95f'
  on-tertiary-fixed: '#2a1700'
  on-tertiary-fixed-variant: '#653e00'
  background: '#f8f9ff'
  on-background: '#0b1c30'
  surface-variant: '#d3e4fe'
typography:
  headline-xl:
    fontFamily: Public Sans
    fontSize: 48px
    fontWeight: '700'
    lineHeight: 56px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Public Sans
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: Public Sans
    fontSize: 28px
    fontWeight: '700'
    lineHeight: 34px
  headline-md:
    fontFamily: Public Sans
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
  body-lg:
    fontFamily: Atkinson Hyperlegible Next
    fontSize: 18px
    fontWeight: '400'
    lineHeight: 28px
  body-md:
    fontFamily: Atkinson Hyperlegible Next
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  label-md:
    fontFamily: Public Sans
    fontSize: 14px
    fontWeight: '600'
    lineHeight: 20px
    letterSpacing: 0.02em
  label-sm:
    fontFamily: Public Sans
    fontSize: 12px
    fontWeight: '700'
    lineHeight: 16px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  unit: 8px
  container-max: 1280px
  gutter: 24px
  margin-desktop: 40px
  margin-mobile: 20px
  stack-gap: 16px
---

## Brand & Style

The design system is anchored in the concept of a "Safety Utility"—a professional, public-facing service that prioritizes clarity over complexity. The brand personality is authoritative yet approachable, positioning the platform as a reliable guardian rather than a technical barrier.

The visual style follows a **Corporate / Modern** aesthetic with a strong emphasis on **Accessibility**. It utilizes generous whitespace to reduce cognitive load and a structured layout to convey stability. By avoiding aggressive cybersecurity tropes like "matrix" visuals or dark-mode-only hacker aesthetics, the design system establishes trust with a broad audience ranging from creative professionals to institutional regulators. The emotional response should be one of relief and confidence.

## Colors

The palette is designed for maximum legibility and semantic clarity.

- **Primary (Security Blue):** Used for core branding, primary actions, and navigational headers. It represents the foundation of trust.
- **Success (Emerald):** Reserved for "Safe" statuses, successful AI detection scans, and verified credentials.
- **Warning (Amber):** Used for "Inconclusive" results or "Mild" manipulation risks.
- **Alert (Crimson):** High-priority indicators for "Artificial" results or security breaches.
- **Neutral:** A range of slate grays used for secondary text and subtle UI borders to maintain a soft, non-threatening environment.

The default mode is **Light**, mimicking official documentation and public utilities to enhance readability and perceived transparency.

## Typography

This design system employs a dual-font strategy to balance authority with extreme legibility. **Public Sans** provides a clean, institutional weight to headlines and UI labels. **Atkinson Hyperlegible Next** is used for all body copy and results-based descriptions to ensure that safety information is accessible to users with low vision or cognitive differences.

Hierarchy is enforced through scale and weight rather than color alone. Headlines should use "Security Blue" to anchor the page, while body text should maintain a high-contrast charcoal gray for sustained reading comfort.

## Layout & Spacing

The layout follows a **Fixed Grid** model on desktop for a structured, "document-like" feel, transitioning to a fluid stack on mobile. 

- **Grid:** A 12-column grid is used for desktop dashboards. Elements like "Image Analysis Results" should span 8 columns, with secondary metadata in a 4-column sidebar.
- **Rhythm:** An 8px base unit drives all spacing. Component internal padding should lean toward "generous" (minimum 16px) to maintain the friendly, open aesthetic.
- **Mobile Reflow:** On mobile devices, sidebars move beneath primary content, and all horizontal margins increase to 20px to ensure touch targets remain clear of the screen edge.

## Elevation & Depth

To maintain a "trustworthy utility" feel, depth is handled with extreme subtlety to avoid looking like a game or a futuristic tech demo.

1.  **Surfaces:** The primary background is a very light "off-white" (Slate 50). All interactive cards use a pure white background.
2.  **Shadows:** Use a single, soft "Ambient Shadow" for elevated elements. It should have a large blur (24px) and very low opacity (4-6%), tinted with a touch of Security Blue to prevent it from looking "dirty."
3.  **Outlines:** Most containers should use a 1px solid border in a light neutral gray (Slate 200). This provides structure without the visual weight of heavy shadows.

## Shapes

The shape language is defined by **16px (1rem)** corner radii on primary containers and buttons. This "Rounded" approach softens the professional tone, making the platform feel approachable and modern rather than rigid or bureaucratic. 

Smaller elements like input fields and tags use the standard 8px radius to maintain internal consistency without becoming "pill-shaped," which can sometimes appear too casual for a security context.

## Components

- **Buttons:** Large, high-contrast targets (minimum 48px height). Primary buttons use a solid Security Blue fill with white text. Success/Warning actions should use their respective semantic colors.
- **Status Indicators:** Never rely on color alone. Every status (Safe, Warning, Alert) must include an accompanying icon (Check, Triangle-Exclamation, Shield-Cross) and a text label.
- **Cards:** White backgrounds with 16px rounded corners and a 1px neutral border. Use for grouping analysis tools and image previews.
- **Input Fields:** Thick 2px borders when focused, using Security Blue to indicate activity. Labels must always be visible (no floating placeholders).
- **AI Detection Badges:** Large, high-visibility chips that use a "Light Fill" (10% opacity of the semantic color) with a dark text overlay for maximum readability of scan results.
- **Lists:** Data lists should use alternating row highlights or subtle dividers to assist horizontal eye tracking across technical metadata.