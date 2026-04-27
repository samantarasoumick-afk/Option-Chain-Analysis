# Architecture & Design Documentation

## System Overview

The Zerodha MCP (Model Context Protocol) server is designed as a bridge between AI models and Zerodha's trading infrastructure, providing real-time market data and intelligent trade analysis.

```
┌─────────────────────────────────────────────────────────────┐
│                      AI Client / MCP Host                    │
└────────────────────────┬────────────────────────────────────┘
                         │ (MCP Protocol - stdio)
                         │
┌────────────────────────▼────────────────────────────────────┐
│                                                              │
│           Zerodha Option Analysis MCP Server                 │
│                                                              │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  MCP Tool Interface (ListTools, CallTool Handlers)   │  │
│  └──────────────────────────────────────────────────────┘  │
│                         │                                    │
│     ┌───────────────────┼───────────────────┐              │
│     │                   │                   │              │
│  ┌──▼──────────┐ ┌──────▼──────┐ ┌────────▼────────┐      │
│  │  Zerodha    │ │   Trade     │ │  Logger &       │      │
│  │  API Client │ │  Analysis   │ │  Configuration  │      │
│  │  (axios)    │ │  Engine     │ │                 │      │
│  └──┬──────────┘ └──────┬──────┘ └────────┬────────┘      │
│     │                   │                   │              │
│  ┌──▼──────────────────▼──────────────────▼────────┐      │
│  │        .env Configuration Management            │      │
│  │  (API credentials, trading parameters)          │      │
│  └───────────────────────────────────────────────────┘      │
│                                                              │
└─────────────────────────────────────────────────────────────┘
                         │
                         │ (HTTPS REST)
                         │
┌────────────────────────▼────────────────────────────────────┐
│         Zerodha Kite Connect API (api.kite.trade)           │
│                                                              │
│  - Option Chain Data       - Quote Management               │
│  - Portfolio Positions     - Order Management               │
│  - Instrument Search       - Risk Analytics                 │
└─────────────────────────────────────────────────────────────┘
```

## Component Architecture

### 1. MCP Server (index.ts)
**Responsibility**: Main MCP protocol handler and tool dispatcher

**Key Features**:
- Implements MCP tools interface
- Validates tool requests
- Dispatches to appropriate handlers
- Formats responses according to MCP spec
- Error handling and logging

**Available Tools**:
- `fetch_option_chain` - Get option chain data
- `get_quotes` - Fetch market quotes
- `analyze_option_chain` - AI-powered analysis
- `get_positions` - Portfolio positions
- `get_portfolio_analysis` - Risk metrics
- `identify_trading_setups` - Strategy detection
- `place_order` - Order execution
- `search_instrument` - Instrument lookup
- `calculate_breakeven` - Options math

### 2. Zerodha API Client (zerodhaClient.ts)
**Responsibility**: Handle all communication with Zerodha's REST API

**Key Interfaces**:
- `ZerodhaConfig`: API credentials
- `OptionChainData`: Option contract data structure
- `PositionData`: Open position data
- `GreeksData`: Option Greeks values

**Methods**:
```typescript
- getOptionChain(symbol: string)
- getQuotes(symbols: string[])
- getPositions()
- placeOrder(...)
- getOrderStatus(orderId: string)
- cancelOrder(orderId: string)
- getHoldings()
- searchInstrument(query: string)
```

**Authentication Flow**:
1. Load credentials from environment variables
2. Create axios instance with auth headers
3. Add response interceptors for error handling
4. Handle token expiry scenarios

**API Endpoints Used**:
- `GET /instruments` - Search instruments
- `GET /quote` - Get current quotes
- `GET /portfolio/positions` - Open positions
- `GET /portfolio/holdings` - Holdings
- `POST /orders/regular` - Place orders
- `GET /orders/{orderId}` - Order status
- `DELETE /orders/{orderId}` - Cancel orders

### 3. Trade Analysis Engine (tradeAnalysisEngine.ts)
**Responsibility**: Perform technical and statistical analysis on trading data

**Key Classes**:
- `TradeAnalysisEngine`: Main analysis orchestrator

**Analysis Features**:

#### Option Analysis
- Greeks calculation and estimation
- Moneyness detection (ITM/ATM/OTM)
- IV-based recommendations
- Support/resistance calculation
- Risk-reward ratio analysis

#### Portfolio Analysis
- Total position value calculation
- P&L aggregation
- Risk metrics compilation
- Position-wise Greeks aggregation

#### Strategy Identification
- **Call Spreads**: Bull/Bear vertical spreads
- **Straddles**: ATM long/short straddles  
- **Butterflies**: Iron butterflies and call butterflies
- **Iron Condors**: Full 4-leg condor strategies

#### Greeks Estimation
Uses simplified models for real-time calculation:
```
Delta = ln(S/K) * 0.4  // Simplified from Black-Scholes
Gamma ≈ random(0, 0.1)  // Placeholder
Theta = -0.05  // Daily decay estimate
Vega = 0.1 * (IV/100)
Rho = 0.01  // Interest rate sensitivity
```

> **Note**: For production use, integrate actual Black-Scholes or similar models

### 4. Logger Module (logger.ts)
**Responsibility**: Centralized logging for debugging and monitoring

**Configuration**:
- Log level from environment variable
- Console output with colors
- File rotation (all.log, error.log)
- Timestamp and level tracking

**Log Levels** (in order):
1. error - Critical failures
2. warn - Non-critical issues
3. info - General information
4. http - API requests/responses
5. debug - Detailed debugging info

## Data Flow Examples

### Example 1: Analyzing an Option Chain

```
User Request: analyze_option_chain(NIFTYNXT50, 21500)
    ↓
[MCP Server] Validates input, checks symbol format
    ↓
[Zerodha Client] getOptionChain("NIFTYNXT50")
    ↓
[REST API] GET /instruments?search=NIFTYNXT50
    ↓
[Zerodha] Returns array of 100s of option contracts
    ↓
[Analysis Engine] analyzeOptionChain(options, 21500)
    →  For each option:
        - Calculate moneyness
        - Estimate Greeks
        - Determine IV status
        - Generate recommendation
        - Calculate breakeven points
    ↓
[MCP Server] Formats top 5 results + summary
    ↓
User receives recommendations with Greeks, risk metrics
```

### Example 2: Portfolio Risk Analysis

```
User Request: get_portfolio_analysis()
    ↓
[MCP Server] Dispatches to portfolio handler
    ↓
[Zerodha Client] getPositions()
    ↓
[REST API] GET /portfolio/positions
    ↓
[Zerodha] Returns all open positions
    ↓
[Analysis Engine] analyzePortfolio(positions)
    →  For each position:
        - Calculate position P&L
        - Add to total value
        - Determine max loss/gain
    →  Aggregate risk metrics
    →  Calculate portfolio-level Greeks
    ↓
[MCP Server] Returns complete portfolio snapshot
    ↓
User sees total value, gains/losses, risk limits
```

## Configuration Management

### Environment Variables (.env)
```env
# Required
ZERODHA_API_KEY=xxxxx
ZERODHA_ACCESS_TOKEN=xxxxx
ZERODHA_USER_ID=xxxxx

# Optional with defaults
MCP_SERVER_PORT=3000
LOG_LEVEL=info
TRADING_SEGMENT=NFO
DEFAULT_OPTION_EXPIRY=WEEKLY
```

### Runtime Configuration
- Loaded via `dotenv` on server startup
- Validated before creating API client
- Warnings logged for missing credentials
- Changes require server restart

## Error Handling Strategy

### API Errors
```
401 Unauthorized
  → Log error
  → Advise token refresh
  → Return user-friendly message

Network Errors
  → Retry with exponential backoff
  → Log failure
  → Return error to user

Input Validation Errors
  → Validate early in tool handler
  → Return specific error message
  → Log for debugging
```

### Recovery Mechanisms
1. **Automatic Retry**: Network timeouts retry 1×
2. **Token Refresh**: Expired tokens should trigger refresh (not implemented yet)
3. **Circuit Breaker**: Prevent repeated failures (not implemented yet)
4. **Graceful Degradation**: Return partial data if available

## Security Considerations

### Credential Management
- ✅ Never store credentials in code
- ✅ Use environment variables only
- ✅ Hide `.env` from git via `.gitignore`
- ✅ Validate API requests before execution

### Input Validation
- ✅ Symbol validation (uppercase, length checks)
- ✅ Quantity validation (positive numbers)
- ✅ Price validation (positive numbers)
- ✅ Order type enumeration

### API Security
- ✅ HTTPS only for API calls
- ✅ Auth headers included automatically
- ✅ Request/response logging (sensitive data filtered)
- ✅ Rate limiting awareness

## Performance Optimizations

### Caching Strategy
Currently: No caching implemented

Recommended for future:
- Option chain cache: 5-minute TTL
- Quote cache: 1-minute TTL
- Instrument search cache: 1-hour TTL
- Portfolio: Real-time (no caching)

### Network Optimization
- Connection pooling via axios defaults
- Gzip compression for responses
- Minimal response parsing (slice top results)

### Computational Optimization
- Greeks: Use approximation formulas vs. full Black-Scholes
- Analysis: Parallel processing for multiple symbols
- Storage: Stream large datasets instead of loading to memory

## Testing Strategy

### Recommended Tests
- **Unit Tests**: Individual functions in engines
- **Integration Tests**: API client with mock Zerodha
- **E2E Tests**: Full user workflows
- **Performance Tests**: Large option chains, portfolios

### Mock Data for Testing
```typescript
const mockOptionChain = [
  {
    symbol: "NIFTYNXT50",
    strikePrice: 21500,
    instrumentType: "CE",
    lastPrice: 150,
    // ...
  }
];
```

## Deployment Considerations

### Development
```bash
npm run dev  # Hot reload with tsx
```

### Production
```bash
npm run build  # Compile TypeScript
npm start      # Run compiled code
```

### Containerization (Future)
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY dist ./dist
CMD ["node", "dist/index.js"]
```

### Environment Management
- Use secure secret management (AWS Secrets, HashiCorp Vault)
- Rotate tokens regularly
- Monitor API rate limits
- Alert on authentication failures

## Future Architecture Improvements

1. **WebSocket Support**: Real-time data streaming
2. **Message Queue**: Async order processing
3. **Cache Layer**: Redis for quotes/chains
4. **Database**: Store historical data and analysis
5. **Analytics**: Track recommendation accuracy
6. **Microservices**: Separate analysis, orders, data
7. **ML Pipeline**: Model training for predictions
8. **Backtesting**: Historical analysis engine

## Scaling Considerations

### Single Server Limits
- ~100 requests/second
- Support for ~1000 concurrent positions
- Option chains with <1000 strikes

### Horizontal Scaling
- Load balance across multiple MCP servers
- Shared credential manager
- Centralized logging (ELK stack)
- Distributed caching (Redis)

## Monitoring & Observability

### Key Metrics to Track
- API response times
- Error rates by endpoint
- Authentication failures
- Order success rate
- Portfolio risk levels

### Recommended Tools
- Prometheus: Metrics collection
- Grafana: Dashboards
- ELK Stack: Log aggregation
- Datadog: APM monitoring
