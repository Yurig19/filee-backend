# Event Contracts

## Compatibility Policy

- Versioned event names are mandatory (`<domain>.<action>.v<version>`).
- `v1` contracts are immutable: removing fields or changing field semantics is forbidden.
- New fields must be additive and backwards compatible.
- Any breaking change requires a new event version (`v2`) and dual-consume period.

## Current Events

### `user.created.v1`

- Producer: `api-gateway`
- Consumers: `notifications-service`
- Schema: `src/core/messaging/schemas/user-created.v1.schema.json`
- Required metadata:
  - `eventId`
  - `eventVersion`
  - `occurredAt`
  - `correlationId`
  - `causationId`

### `file.created.v1`

- Producer: `api-gateway`
- Consumers: `notifications-service`
- Schema: `src/core/messaging/schemas/file-created.v1.schema.json`
- Required metadata:
  - `eventId`
  - `eventVersion`
  - `occurredAt`
  - `correlationId`
  - `causationId`

## Validation and Gates

- Runtime validation:
  - producers validate before publish
  - consumers validate before processing
- CI validation:
  - `pnpm test:contracts`
- Quality gate:
  - `pnpm quality:gate`

