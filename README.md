# Option-Chain-Analysis with Zerodha MCP

A comprehensive MCP (Model Context Protocol) server for Zerodha trade analysis and option chain research. This application connects to Zerodha's Kite Connect API to provide real-time option data, advanced trade analysis, and intelligent trading strategy recommendations.

## Features

### Core Capabilities
- **Real-time Option Chain Data**: Fetch live option chain data for any underlying symbol
- **Market Quotes**: Get current prices and market data for multiple instruments
- **Portfolio Analysis**: Comprehensive analysis of open positions with risk metrics
- **Advanced Trade Analysis**: Greeks calculation, support/resistance levels, risk-reward analysis
- **Trading Strategy Identification**: Automatically identifies optimal spreads, straddles, and butterfly strategies
- **Order Management**: Place, track, and cancel orders directly through the API
- **Instrument Search**: Quick search functionality for instruments by name or symbol

### Analysis Features
- **Greeks Calculation**: Delta, Gamma, Theta, Vega, and Rho analysis
- **Risk Metrics**: Portfolio-level risk assessment and max loss/gain calculations
- **Strategy Detection**: Automatic identification of:
  - Call Spreads
  - Straddles
  - Butterfly Spreads
  - Iron Condors
- **Breakeven Analysis**: Calculate profit zones for option strategies
- **Trend Analysis**: Support and resistance level calculations

## Installation & Setup

### Prerequisites
- Node.js 18 or higher
- npm or yarn
- Zerodha Kite Connect API credentials

### Step 1: Install Dependencies
```bash
npm install
```

### Step 2: Configure Zerodha Credentials
Create a `.env` file in the project root based on `.env.example`:

```bash
cp .env.example .env
```

Edit `.env` and add your Zerodha credentials:
```env
ZERODHA_API_KEY=your_api_key_here
ZERODHA_ACCESS_TOKEN=your_access_token_here
ZERODHA_USER_ID=your_user_id_here
MCP_SERVER_PORT=3000
LOG_LEVEL=info
```

### Step 3: Build the Project
```bash
npm run build
```

### Step 4: Start the Server
```bash
npm start
```

For development with hot reload:
```bash
npm run dev
```

## Getting Zerodha Credentials

1. Login to your Zerodha account at https://kite.zerodha.com/
2. Go to Settings → API Console
3. Create a new API token by requesting access
4. Once approved, generate your access token and get your API key
5. Store these securely in your `.env` file

### Environment Variables
| Variable | Description | Example |
|----------|-------------|---------|
| `ZERODHA_API_KEY` | Your Kite Connect API key | `xxxxxxx` |
| `ZERODHA_ACCESS_TOKEN` | Your access token | `xxxxxxx` |
| `ZERODHA_USER_ID` | Your Zerodha user ID | `XX12345` |
| `MCP_SERVER_PORT` | Server port (optional) | `3000` |
| `LOG_LEVEL` | Logging level | `info` |

## MCP Tools Available

### Data Fetching Tools

#### `fetch_option_chain`
Fetch complete option chain data for a symbol.
```json
{
  "symbol": "NIFTYNXT50"
}
```

#### `get_quotes`
Get current market quotes for multiple symbols.
```json
{
  "symbols": ["NIFTYNXT50", "BANKNIFTY", "SENSEX"]
}
```

#### `search_instrument`
Search for instruments by name or symbol.
```json
{
  "query": "NIFTY"
}
```

### Analysis Tools

#### `analyze_option_chain`
Analyze option chain with recommendations for each strike.
```json
{
  "symbol": "NIFTYNXT50",
  "spotPrice": 21500
}
```

#### `analyze_portfolio`
Get comprehensive portfolio analysis.
```json
{}
```

#### `identify_trading_setups`
Automatically identify potential trading strategies.
```json
{
  "symbol": "BANKNIFTY",
  "spotPrice": 45000
}
```

#### `calculate_breakeven`
Calculate breakeven points for option positions.
```json
{
  "strikePrice": 21500,
  "premium": 150,
  "optionType": "CE"
}
```

### Order Management Tools

#### `get_positions`
Fetch all open positions.
```json
{}
```

#### `place_order`
Place a new buy or sell order.
```json
{
  "symbol": "NIFTYNXT50",
  "quantity": 50,
  "price": 21500,
  "side": "BUY",
  "orderType": "LIMIT"
}
```

## Project Structure

```
├── src/
│   ├── index.ts              # Main MCP server entry point
│   ├── zerodhaClient.ts      # Zerodha API client
│   ├── tradeAnalysisEngine.ts # Analysis engine
│   └── logger.ts             # Logging configuration
├── .env.example              # Example environment file
├── tsconfig.json             # TypeScript configuration
└── package.json              # Project dependencies
```

## Understanding the Analysis Engine

### Greeks Calculation
The analysis engine calculates option Greeks to help you understand price sensitivity:
- **Delta**: Rate of change of option price with underlying price
- **Gamma**: Rate of change of delta
- **Theta**: Time decay (daily loss)
- **Vega**: Sensitivity to volatility changes
- **Rho**: Sensitivity to interest rate changes

### Risk Metrics
Portfolio analysis includes:
- Total portfolio value
- Realized and unrealized P&L
- Maximum potential loss and gain
- Risk-reward ratio
- Position-wise Greeks aggregation

### Trading Setups
The engine identifies optimal positions when conditions are met:
- **Call Spreads**: Identified when there are 2+ call options with appropriate strikes
- **Straddles**: Identified when both ATM call and put are liquid
- **Butterflies**: Identified when there are 3 call options in sequence
- **Iron Condors**: Identified when all 4 strikes (2 calls, 2 puts) are available

## API Response Format

All API responses follow a consistent JSON format:

### Success Response
```json
{
  "status": "SUCCESS",
  "data": {
    // Tool-specific data
  },
  "timestamp": "2024-04-21T10:30:00Z"
}
```

### Error Response
```json
{
  "status": "ERROR",
  "error": "Error message",
  "details": "Extended error details"
}
```

## Trading Strategy Examples

### Example 1: Bull Call Spread
```json
{
  "name": "Bull Call Spread",
  "longCall": 21500,
  "shortCall": 21600,
  "maxProfit": "Limited to difference minus premium",
  "maxLoss": "Limited to premium paid"
}
```

### Example 2: Iron Condor
```json
{
  "name": "Iron Condor",
  "shortCall": 21600,
  "longCall": 21700,
  "shortPut": 21400,
  "longPut": 21300,
  "maxProfit": "Total premium received",
  "maxLoss": "Width of spread minus premium received"
}
```

## Logging

Logs are stored in the `logs/` directory:
- `logs/all.log` - All log entries
- `logs/error.log` - Error entries only

Set `LOG_LEVEL` environment variable to control logging:
- `error` - Only errors
- `warn` - Errors and warnings
- `info` - Errors, warnings, and info (default)
- `debug` - All including debug messages

## Security Considerations

1. **Never commit `.env` file** - Always use `.env.example` as template
2. **API Key Protection** - Store keys securely, never share publicly
3. **Access Token Expiry** - Tokens expire periodically; implement refresh logic
4. **Order Validation** - Always validate order details before placing
5. **Rate Limiting** - Respect Zerodha API rate limits

## Troubleshooting

### Connection Issues
```
Error: Unauthorized: Access token may have expired
```
**Solution**: Regenerate your access token in Zerodha API console and update `.env`

### Missing Credentials
```
Warning: Zerodha credentials not found in environment variables
```
**Solution**: Ensure `.env` file exists and contains valid credentials

### Network Errors
```
Error: ECONNREFUSED - Connection refused
```
**Solution**: Check if Zerodha API servers are accessible and your network allows API calls

## Development

### Build for Production
```bash
npm run build
```

### Run Tests (when added)
```bash
npm test
```

### Code Style
The project uses TypeScript strict mode for type safety.

## Performance Notes

- Option chain data for large underlyings can be large; responses are paginated
- Portfolio analysis is optimized for portfolios with <100 positions
- Greeks calculations use approximations; for precise values, integrate Black-Scholes
- API calls are cached where applicable to reduce latency

## Future Enhancements

- [ ] WebSocket support for real-time updates
- [ ] Advanced Greeks calculations using Black-Scholes model
- [ ] Machine learning-based strategy recommendations
- [ ] Historical backtesting engine
- [ ] Risk management rules and alerts
- [ ] Multi-leg order placement (spreads as single order)
- [ ] Performance analytics and statistics
- [ ] Export capabilities (CSV, PDF reports)

## Support & Documentation

- [Zerodha Kite Connect API Documentation](https://kite.trade/docs/connect/v3/)
- [MCP Protocol Documentation](https://modelcontextprotocol.io/)
- [Option Trading Resources](https://support.zerodha.com/category/margin-product-and-reports/margins/articles)

## License

This project is licensed under the MIT License.

## Disclaimer

This tool is for educational and analysis purposes. Trading stocks and options involves substantial risk of loss. The developers are not responsible for any losses incurred. Always validate analysis before making trading decisions and consider consulting with a financial advisor.
