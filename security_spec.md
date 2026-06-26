# Universal Ombor Tizimi Security Specification

## Data Invariants
1. A product must have a name, category, quantity, unit, and status.
2. Categories must be one of: `clothing`, `market`, `accessories`, `furniture`, `fabric`.
3. Quantity and Price must be numbers.
4. Timestamps (`createdAt`, `updatedAt`) must be strictly validated.
5. Soft-delete (`status: 'deleted'`) is used instead of hard deletion.

## The "Dirty Dozen" Payloads (Deny cases)
1. Missing `name` field.
2. Invalid `category` (e.g., "invalid_cat").
3. Negative `quantity`.
4. Non-numeric `price`.
5. Spoofing `createdAt` (not server timestamp).
6. Unauthorized user trying to create a product.
7. User trying to modify `createdAt` after creation.
8. User trying to change `lastOperatorEmail` to someone else's email.
9. Excessively long `name` (>1MB).
10. Malicious characters in document ID (if client-generated).
11. Updating a deleted product (unless restoring).
12. Creating a product without being `email_verified` (optional but good).
