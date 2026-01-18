#!/bin/bash

# Load Generator Script for SigNoz Demo App
# This script generates traffic to test RED metrics

BASE_URL="${1:-http://localhost:30080}"
DURATION="${2:-60}"  # Duration in seconds
CONCURRENCY="${3:-5}"  # Number of concurrent requests

echo "🚀 Starting load generation"
echo "   Target: $BASE_URL"
echo "   Duration: ${DURATION}s"
echo "   Concurrency: $CONCURRENCY"
echo ""

# Endpoints to hit
ENDPOINTS=(
  "GET /api/hello"
  "GET /api/slow"
  "GET /api/unstable"
  "GET /api/external"
  "POST /api/items"
)

# Function to make requests
make_request() {
  local endpoint=$1
  local method=$(echo "$endpoint" | cut -d' ' -f1)
  local path=$(echo "$endpoint" | cut -d' ' -f2)
  
  if [ "$method" == "POST" ]; then
    curl -s -X POST "${BASE_URL}${path}" \
      -H "Content-Type: application/json" \
      -d '{"name": "test-item", "value": "test-value"}' > /dev/null
  else
    curl -s "${BASE_URL}${path}" > /dev/null
  fi
}

# Run load generation
END_TIME=$(($(date +%s) + DURATION))
REQUEST_COUNT=0

while [ $(date +%s) -lt $END_TIME ]; do
  for ((i=0; i<CONCURRENCY; i++)); do
    # Pick random endpoint
    RANDOM_INDEX=$((RANDOM % ${#ENDPOINTS[@]}))
    ENDPOINT="${ENDPOINTS[$RANDOM_INDEX]}"
    
    make_request "$ENDPOINT" &
    REQUEST_COUNT=$((REQUEST_COUNT + 1))
  done
  
  # Small delay between batches
  sleep 0.2
done

wait

echo ""
echo "✅ Load generation complete"
echo "   Total requests: $REQUEST_COUNT"
echo ""
echo "Check SigNoz UI at http://localhost:8080 for:"
echo "  - Services → signoz-demo-app"
echo "  - Traces → Filter by service"
echo "  - Logs → Filter by service"
