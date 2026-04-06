# Web Customer shared tokens fix

This fix resolves the Docker/Vite build error caused by importing CSS tokens from `packages/shared` while the isolated `web-customer` Docker image only copied `apps/web-customer`.

## Root cause
`apps/web-customer/src/styles.css` imported:

```css
@import "../../../packages/shared/src/ui/tokens.css";
```

That path exists in the repo, but not inside the isolated Docker image built only from `apps/web-customer`.

## Fix applied
- Copied the shared CSS tokens into `apps/web-customer/src/theme/tokens.css`
- Updated `apps/web-customer/src/styles.css` to import the local file

## Result
`web-customer` can now build in isolation without depending on `packages/shared` being copied into the image.
