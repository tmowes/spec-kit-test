# T004 Implementation: Contract Test for POST /api/v1/albums

## Task Status: ✅ COMPLETE

### What was implemented:
- **Contract test file**: `tests/contract/albums-post.test.ts`
- **Test coverage**: 7 comprehensive test cases for album creation API
- **Package script**: Added `bun run test:contract` command
- **TDD Red Phase**: All tests are failing as expected

### Test Cases Implemented:

1. **Happy Path**: Create album with valid data
   - Validates response structure and data types
   - Checks all required fields are present
   - Verifies ISO date format

2. **Validation Tests**:
   - Missing name (400 error)
   - Empty name (400 error)
   - Name too long >100 chars (400 error)
   - Duplicate album name (400 error)

3. **Edge Cases**:
   - Optional description field handling
   - Server error scenarios (500 error)

### API Contract Validation:

The test validates the exact contract specified in `specs/001-build-an-application/contracts/api-spec.md`:

**Request Format:**
```json
{
  "name": "Album Name",
  "description": "Optional description"
}
```

**Response Format (201 Created):**
```json
{
  "id": 1,
  "name": "Album Name",
  "description": "Optional description",
  "created_at": "2024-12-01T10:00:00Z",
  "sort_order": 2,
  "cover_photo_id": null,
  "photo_count": 0
}
```

### TDD Status:

✅ **RED PHASE** (Complete): Tests written and failing
- All 7 tests fail with "Connection refused"
- This is correct - no implementation exists yet

⏳ **GREEN PHASE** (Pending): Implementation tasks (T008+)
- API endpoint creation
- Database integration
- Business logic implementation

⏳ **REFACTOR PHASE** (Pending): Code optimization after green

### Commands:

```bash
# Run just the contract tests
bun run test:contract

# Run specific contract test
bun test tests/contract/albums-post.test.ts

# Run all tests
bun test
```

### Next Steps:

These tests will guide the implementation in later tasks:
- **T008+**: Create album model and service
- **T011+**: Implement actual API endpoints
- **T015+**: Database integration

The tests will turn green as implementation progresses, following TDD methodology.

### File Structure:

```
tests/
└── contract/
    └── albums-post.test.ts    # ✅ T004 Complete
    └── albums-get.test.ts     # 🔄 Next: T005
    └── photos-*.test.ts       # 🔄 Future tasks
```
