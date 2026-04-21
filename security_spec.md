# Firebase Security Specification

## Data Invariants
1. `projects`: Must have a title and imageUrl. Title cannot be longer than 200 chars.
2. `categories`: Must have a title.
3. `site_config/main`: Stores the entire state. Only admins can write.
4. All IDs must be valid strings.

## The "Dirty Dozen" Payloads
1. **Unauthenticated Write**: Attempting to create a project without logging in.
2. **Missing Required Field**: Creating a project without a `title`.
3. **Identity Spoofing**: Trying to set a custom field like `isAdmin: true` on a user doc (if we had one).
4. **Giant ID Payload**: Injecting a 1MB string as a document ID.
5. **Giant Field Payload**: Injecting a massive string into the `title` field.
6. **Path Poisoning**: Using `../` in a document path.
7. **Invalid Type**: Sending a `number` to a field expected to be a `string`.
8. **Unauthorized Update**: A non-admin user trying to change `site_config`.
9. **Illegal Field Injection**: Adding an `isVerified` field to a project that isn't in the schema.
10. **Timestamp Manipulation**: Sending a client-side timestamp instead of a server-side one for `createdAt`.
11. **Terminal State Break**: If we had a terminal state, trying to move out of it.
12. **Relational Sync Break**: Creating a project with a non-existent category ID (if enforced).

## Test Runner (Reference)
Tests would verify `PERMISSION_DENIED` for all above payloads using `@firebase/rules-unit-testing`.
