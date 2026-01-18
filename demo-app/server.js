// Load instrumentation first - MUST be before other imports
// This single line is ALL you need - just like Datadog!
require('./instrumentation');

const express = require('express');
const winston = require('winston');
const { metrics } = require('@opentelemetry/api');

const app = express();
const PORT = process.env.PORT || 3000;

// Configure Winston logger - logs will be automatically correlated with traces
const logger = winston.createLogger({
    level: 'info',
    format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json()
    ),
    transports: [
        new winston.transports.Console()
    ]
});

// =============================================================================
// CUSTOM METRICS (Optional - only if you want custom business metrics)
// Auto-instrumentation already provides HTTP metrics, but these are extras
// =============================================================================
const meter = metrics.getMeter('signoz-demo-app');

// Custom business metrics (optional - these are in addition to auto-captured metrics)
const requestCounter = meter.createCounter('http_requests_total', {
    description: 'Total number of HTTP requests',
});

const errorCounter = meter.createCounter('http_errors_total', {
    description: 'Total number of HTTP errors',
});

const requestDuration = meter.createHistogram('http_request_duration_ms', {
    description: 'HTTP request duration in milliseconds',
    unit: 'ms',
});

// Middleware to track custom metrics (optional enhancement)
app.use((req, res, next) => {
    const startTime = Date.now();

    res.on('finish', () => {
        const duration = Date.now() - startTime;
        const labels = {
            method: req.method,
            route: req.path,
            status_code: res.statusCode.toString(),
        };

        requestCounter.add(1, labels);
        requestDuration.record(duration, labels);

        if (res.statusCode >= 400) {
            errorCounter.add(1, labels);
        }

        // Logging is automatically correlated with trace IDs by auto-instrumentation
        logger.info('Request completed', {
            method: req.method,
            path: req.path,
            statusCode: res.statusCode,
            duration: `${duration}ms`,
        });
    });

    next();
});

// Parse JSON bodies
app.use(express.json());

// =============================================================================
// ENDPOINTS - Notice: NO manual span creation needed!
// Auto-instrumentation handles all tracing automatically
// =============================================================================

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// Simple endpoint - traces are automatically created
app.get('/api/hello', (req, res) => {
    logger.info('Hello endpoint called');
    res.json({
        message: 'Hello from SigNoz Demo!',
        timestamp: new Date().toISOString()
    });
});

// Endpoint with simulated delay - auto-instrumented, duration captured automatically
app.get('/api/slow', async (req, res) => {
    const delay = Math.random() * 2000 + 500; // 500-2500ms delay
    logger.info(`Slow endpoint called, simulating ${Math.round(delay)}ms delay`);

    await new Promise(resolve => setTimeout(resolve, delay));

    res.json({
        message: 'Slow response completed',
        delay: `${Math.round(delay)}ms`,
        timestamp: new Date().toISOString()
    });
});

// Endpoint that randomly fails - errors are automatically captured in traces
app.get('/api/unstable', (req, res) => {
    const shouldFail = Math.random() < 0.3; // 30% failure rate

    if (shouldFail) {
        logger.error('Unstable endpoint failed intentionally');
        return res.status(500).json({
            error: 'Something went wrong!',
            timestamp: new Date().toISOString()
        });
    }

    logger.info('Unstable endpoint succeeded');
    res.json({
        message: 'Request succeeded!',
        timestamp: new Date().toISOString()
    });
});

// Simulated database operations - if you use a real DB client (pg, mysql2, mongoose),
// auto-instrumentation will create child spans automatically!
app.get('/api/users', async (req, res) => {
    logger.info('Fetching users from database');

    // Simulate database query - in real app, this would be:
    // const users = await db.query('SELECT * FROM users');
    // Auto-instrumentation would trace this automatically
    await new Promise(resolve => setTimeout(resolve, Math.random() * 100 + 50));

    const users = [
        { id: 1, name: 'Alice', email: 'alice@example.com' },
        { id: 2, name: 'Bob', email: 'bob@example.com' },
        { id: 3, name: 'Charlie', email: 'charlie@example.com' },
    ];

    res.json(users);
});

// Simulated external HTTP call - if using axios/fetch, auto-instrumented!
app.get('/api/external', async (req, res) => {
    logger.info('Making external API call');

    // Simulate external API call - in real app:
    // const response = await axios.get('https://api.example.com/data');
    // Auto-instrumentation would create a child span for this HTTP call
    await new Promise(resolve => setTimeout(resolve, Math.random() * 300 + 100));

    res.json({
        message: 'External API call completed',
        data: { source: 'external-api', value: Math.random() },
        timestamp: new Date().toISOString()
    });
});

// POST endpoint - all HTTP methods are auto-traced
app.post('/api/items', (req, res) => {
    const { name, value } = req.body;

    if (!name) {
        logger.warn('Item creation failed: missing name');
        return res.status(400).json({ error: 'Name is required' });
    }

    const item = {
        id: Math.random().toString(36).substring(7),
        name,
        value: value || 'default',
        createdAt: new Date().toISOString()
    };

    logger.info('Item created successfully', { itemId: item.id });
    res.status(201).json(item);
});

// Endpoint with nested async operations
app.get('/api/checkout', async (req, res) => {
    logger.info('Processing checkout');

    // In a real app with actual DB/HTTP clients, each of these would 
    // automatically get child spans created by auto-instrumentation:

    // 1. Validate cart (simulated)
    await new Promise(resolve => setTimeout(resolve, 20));

    // 2. Check inventory (simulated DB query)
    await new Promise(resolve => setTimeout(resolve, 50));

    // 3. Process payment (simulated external HTTP call)
    await new Promise(resolve => setTimeout(resolve, 200));

    // 4. Create order (simulated DB write)
    await new Promise(resolve => setTimeout(resolve, 30));

    // 5. Send confirmation (simulated)
    await new Promise(resolve => setTimeout(resolve, 10));

    res.json({
        orderId: Math.random().toString(36).substring(7),
        status: 'completed',
        timestamp: new Date().toISOString()
    });
});

// Error handling middleware - errors automatically captured in traces
app.use((err, req, res, next) => {
    logger.error('Unhandled error', { error: err.message, stack: err.stack });
    res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
    logger.info(`🚀 SigNoz Demo App running on port ${PORT}`);
    logger.info('');
    logger.info('✨ Auto-instrumentation is handling all tracing automatically!');
    logger.info('   No manual span creation needed - just like Datadog APM.');
    logger.info('');
    logger.info('Available endpoints:');
    logger.info('  GET  /health       - Health check');
    logger.info('  GET  /api/hello    - Simple hello endpoint');
    logger.info('  GET  /api/slow     - Simulated slow endpoint (500-2500ms)');
    logger.info('  GET  /api/unstable - 30% error rate endpoint');
    logger.info('  GET  /api/users    - Simulated database query');
    logger.info('  GET  /api/external - Simulated external API call');
    logger.info('  POST /api/items    - Create item endpoint');
    logger.info('  GET  /api/checkout - Multi-step checkout simulation');
});
