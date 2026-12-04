#!/usr/bin/env bash
# scripts/smoke-test.sh — Sprint 1 verification (parents refactor + pagination)
set -euo pipefail

BASE="http://localhost:5000"
command -v jq >/dev/null 2>&1 || { echo "❌ jq is required"; exit 1; }

banner() { printf "\n\033[1;36m── %s ──\033[0m\n" "$1"; }
assert()  { if [ "$1" != "$2" ]; then echo "❌ Expected [$2] got [$1]"; exit 1; fi }

banner "1. Admin login"
ADMIN_TOKEN=$(curl -sf -X POST "$BASE/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@elimsch.com","password":"Password123!"}' | jq -r .data.token)
echo "admin token: ${ADMIN_TOKEN:0:20}…"

banner "2. Login rejected for removed parent role"
RESP=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"mary@example.com","password":"Password123!"}')
assert "$RESP" "401"
echo "parent login blocked (HTTP $RESP) ✓"

banner "3. Discover IDs"
ROUTES=$(curl -sf "$BASE/api/routes?limit=100" -H "Authorization: Bearer $ADMIN_TOKEN")
USERS=$(curl -sf "$BASE/api/users?limit=100" -H "Authorization: Bearer $ADMIN_TOKEN")
VEHICLES=$(curl -sf "$BASE/api/vehicles?limit=100" -H "Authorization: Bearer $ADMIN_TOKEN")
PARENTS=$(curl -sf "$BASE/api/parents?limit=100" -H "Authorization: Bearer $ADMIN_TOKEN")
STUDENTS=$(curl -sf "$BASE/api/students?limit=100" -H "Authorization: Bearer $ADMIN_TOKEN")

AM_ROUTE=$(echo "$ROUTES"   | jq -r '.data.items[] | select(.shiftType=="am") | ._id' | head -1)
VEHICLE=$(echo "$VEHICLES"  | jq -r '.data.items[0]._id')
DRIVER=$(echo "$USERS"      | jq -r '.data.items[] | select(.role=="driver")    | ._id' | head -1)
CODRIVER=$(echo "$USERS"    | jq -r '.data.items[] | select(.role=="co-driver") | ._id' | head -1)
PARENT=$(echo "$PARENTS"    | jq -r '.data.items[0]._id')
STUDENT1=$(echo "$STUDENTS" | jq -r '.data.items[0]._id')
STUDENT1_QR=$(echo "$STUDENTS" | jq -r '.data.items[0].qrCodeIdentifier')
STUDENT2_QR=$(echo "$STUDENTS" | jq -r '.data.items[1].qrCodeIdentifier')

echo "PARENT    = $PARENT"
echo "STUDENT1  = $STUDENT1"
echo "STUDENT1_QR = $STUDENT1_QR"

banner "4. Create today's AM trip"
TODAY=$(date +%Y-%m-%d)
TRIP_JSON=$(curl -s -X POST "$BASE/api/trips" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H "Content-Type: application/json" \
  -d "{\"routeId\":\"$AM_ROUTE\",\"vehicleId\":\"$VEHICLE\",\"driverId\":\"$DRIVER\",\"coDriverId\":\"$CODRIVER\",\"date\":\"$TODAY\"}")
TRIP=$(echo "$TRIP_JSON" | jq -r '.data._id')
MANIFEST_COUNT=$(echo "$TRIP_JSON" | jq -r '.data.attendanceManifest | length')
echo "TRIP = $TRIP   manifest: $MANIFEST_COUNT students"
[ -z "$TRIP" ] && { echo "❌ Trip creation failed"; exit 1; }

banner "5. Duplicate trip → 409"
RESP=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/api/trips" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H "Content-Type: application/json" \
  -d "{\"routeId\":\"$AM_ROUTE\",\"vehicleId\":\"$VEHICLE\",\"driverId\":\"$DRIVER\",\"date\":\"$TODAY\"}")
assert "$RESP" "409"

banner "6. Start trip"
curl -s -X PATCH "$BASE/api/trips/$TRIP/status" -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" -d '{"status":"in-progress"}' | jq -r .message

banner "7. Co-driver boards student 1 by ID"
CO_TOKEN=$(curl -sf -X POST "$BASE/api/auth/login" -H "Content-Type: application/json" \
  -d '{"email":"codriver@elimsch.com","password":"Password123!"}' | jq -r .data.token)
curl -s -X PATCH "$BASE/api/trips/$TRIP/manifest" -H "Authorization: Bearer $CO_TOKEN" \
  -H "Content-Type: application/json" -d "{\"studentId\":\"$STUDENT1\",\"status\":\"boarded\"}" \
  | jq -r '.message'

banner "8. Co-driver boards student 2 by QR"
curl -s -X PATCH "$BASE/api/trips/$TRIP/manifest" -H "Authorization: Bearer $CO_TOKEN" \
  -H "Content-Type: application/json" -d "{\"qrCodeIdentifier\":\"$STUDENT2_QR\",\"status\":\"boarded\"}" \
  | jq -r '.message'

banner "9. Parent CRUD — create, list, get, update"
NEW_PARENT_JSON=$(curl -s -X POST "$BASE/api/parents" -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Parent","phone":"+254711111111","email":"testparent@example.com","relationship":"guardian"}')
NEW_PARENT=$(echo "$NEW_PARENT_JSON" | jq -r '.data._id')
echo "created parent: $NEW_PARENT"

curl -s "$BASE/api/parents?search=Test" -H "Authorization: Bearer $ADMIN_TOKEN" | jq '.data.pagination'

curl -s -X PATCH "$BASE/api/parents/$NEW_PARENT" -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" -d '{"phone":"+254722222222"}' | jq -r '.data.phone'

banner "10. Parent delete with no children → succeeds"
RESP=$(curl -s -o /dev/null -w "%{http_code}" -X DELETE "$BASE/api/parents/$NEW_PARENT" \
  -H "Authorization: Bearer $ADMIN_TOKEN")
assert "$RESP" "200"
echo "deleted empty parent ✓"

banner "11. Parent delete with children → 400"
RESP=$(curl -s -o /dev/null -w "%{http_code}" -X DELETE "$BASE/api/parents/$PARENT" \
  -H "Authorization: Bearer $ADMIN_TOKEN")
assert "$RESP" "400"
echo "blocked delete of parent with children ✓"

banner "12. Admin creates user with 'parent' role → 400"
RESP=$(curl -s -o /dev/null -w "%{http_code}" -X POST "$BASE/api/users" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H "Content-Type: application/json" \
  -d '{"name":"X","email":"x@x.com","password":"Password123!","role":"parent","phone":"+1"}')
assert "$RESP" "400"
echo "parent role rejected at schema level ✓"

banner "13. Pagination on /api/users"
curl -s "$BASE/api/users?page=1&limit=2" -H "Authorization: Bearer $ADMIN_TOKEN" \
  | jq '.data.pagination'

banner "14. Pagination page 2 differs from page 1"
P1=$(curl -s "$BASE/api/users?page=1&limit=1" -H "Authorization: Bearer $ADMIN_TOKEN" | jq -r '.data.items[0]._id')
P2=$(curl -s "$BASE/api/users?page=2&limit=1" -H "Authorization: Bearer $ADMIN_TOKEN" | jq -r '.data.items[0]._id')
[ "$P1" != "$P2" ] && echo "page 1 ≠ page 2 ✓" || { echo "❌ pages identical"; exit 1; }

banner "15. Fuel log — odometer bump"
curl -s -X POST "$BASE/api/fuel-logs" -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"vehicleId\":\"$VEHICLE\",\"tripId\":\"$TRIP\",\"litersAdded\":40,\"totalCost\":6000,\"odometerReading\":45200}" \
  | jq '{message: .message, odometerUpdated: .data.odometerUpdated}'

banner "16. Complete trip"
curl -s -X PATCH "$BASE/api/trips/$TRIP/status" -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" -d '{"status":"completed"}' | jq -r .data.status

banner "17. Illegal transition → 400"
curl -s -X PATCH "$BASE/api/trips/$TRIP/status" -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H "Content-Type: application/json" -d '{"status":"in-progress"}' | jq -r .message

banner "18. Driver scoped to own trips"
DRV_TOKEN=$(curl -sf -X POST "$BASE/api/auth/login" -H "Content-Type: application/json" \
  -d '{"email":"driver@elimsch.com","password":"Password123!"}' | jq -r .data.token)
curl -s "$BASE/api/trips/active" -H "Authorization: Bearer $DRV_TOKEN" \
  | jq '{count: (.data|length)}'

echo -e "\n\033[1;32m✅ SPRINT 1 SMOKE TEST COMPLETE\033[0m\n"