import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  ListToolsRequestSchema,
  CallToolRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import {
  Tool,
  TextContent,
} from "@modelcontextprotocol/sdk/types.js";
import * as dotenv from "dotenv";
import { logger } from "./logger";
import { ZerodhaAPIClient, ZerodhaConfig } from "./zerodhaClient";
import { TradeAnalysisEngine } from "./tradeAnalysisEngine";

dotenv.config();

const zerodhaConfig: ZerodhaConfig = {
  apiKey: process.env.ZERODHA_API_KEY || "",
  accessToken: process.env.ZERODHA_ACCESS_TOKEN || "",
  userId: process.env.ZERODHA_USER_ID || "",
};

if (!zerodhaConfig.apiKey || !zerodhaConfig.accessToken) {
  logger.warn("Zerodha credentials not found in environment variables");
}

const zerodhaClient = new ZerodhaAPIClient(zerodhaConfig, logger);
const analysisEngine = new TradeAnalysisEngine(logger);

const server = new Server({
  name: "zerodha-option-analysis",
  version: "1.0.0",
});

// Tool definitions
const tools: Tool[] = [
  {
    name: "fetch_option_chain",
    description: "Fetch option chain data for a specific symbol from Zerodha",
    inputSchema: {
      type: "object" as const,
      properties: {
        symbol: {
          type: "string",
          description: "Trading symbol (e.g., NIFTYNXT50, BANKNIFTY, SENSEX)",
        },
      },
      required: ["symbol"],
    },
  },
  {
    name: "get_quotes",
    description: "Get current market quotes for one or more symbols",
    inputSchema: {
      type: "object" as const,
      properties: {
        symbols: {
          type: "array",
          items: { type: "string" },
          description: "Array of trading symbols to fetch quotes for",
        },
      },
      required: ["symbols"],
    },
  },
  {
    name: "analyze_option_chain",
    description: "Analyze option chain data and provide recommendations",
    inputSchema: {
      type: "object" as const,
      properties: {
        symbol: {
          type: "string",
          description: "Trading symbol to analyze",
        },
        spotPrice: {
          type: "number",
          description: "Current spot price of the underlying",
        },
      },
      required: ["symbol", "spotPrice"],
    },
  },
  {
    name: "get_positions",
    description: "Fetch current open positions and balances",
    inputSchema: {
      type: "object" as const,
      properties: {},
    },
  },
  {
    name: "get_portfolio_analysis",
    description: "Get comprehensive portfolio analysis with risk metrics",
    inputSchema: {
      type: "object" as const,
      properties: {},
    },
  },
  {
    name: "identify_trading_setups",
    description: "Identify potential trading setups (spreads, straddles, butterflies)",
    inputSchema: {
      type: "object" as const,
      properties: {
        symbol: {
          type: "string",
          description: "Trading symbol to analyze for setups",
        },
        spotPrice: {
          type: "number",
          description: "Current spot price of the underlying",
        },
      },
      required: ["symbol", "spotPrice"],
    },
  },
  {
    name: "place_order",
    description: "Place a new buy or sell order",
    inputSchema: {
      type: "object" as const,
      properties: {
        symbol: {
          type: "string",
          description: "Trading symbol",
        },
        quantity: {
          type: "number",
          description: "Order quantity",
        },
        price: {
          type: "number",
          description: "Order price",
        },
        side: {
          type: "string",
          enum: ["BUY", "SELL"],
          description: "Buy or Sell",
        },
        orderType: {
          type: "string",
          enum: ["MARKET", "LIMIT", "STOP"],
          description: "Order type",
        },
      },
      required: ["symbol", "quantity", "price", "side", "orderType"],
    },
  },
  {
    name: "search_instrument",
    description: "Search for instruments by name or symbol",
    inputSchema: {
      type: "object" as const,
      properties: {
        query: {
          type: "string",
          description: "Search query (symbol or name)",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "calculate_breakeven",
    description: "Calculate breakeven points for option strategies",
    inputSchema: {
      type: "object" as const,
      properties: {
        strikePrice: {
          type: "number",
          description: "Strike price of the option",
        },
        premium: {
          type: "number",
          description: "Premium paid or received",
        },
        optionType: {
          type: "string",
          enum: ["CE", "PE"],
          description: "Option type - Call (CE) or Put (PE)",
        },
      },
      required: ["strikePrice", "premium", "optionType"],
    },
  },
];

// List tools handler
server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools,
}));

// Call tool handler
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  try {
    const { name, arguments: rawArgs } = request.params;
    const args = (rawArgs || {}) as Record<string, unknown>;
    logger.info(`Executing tool: ${name} with args: ${JSON.stringify(args)}`);

    let result: string;

    switch (name) {
      case "fetch_option_chain": {
        const optionChain = await zerodhaClient.getOptionChain(args.symbol as string);
        result = JSON.stringify({
          symbol: args.symbol as string,
          count: optionChain.length,
          data: optionChain.slice(0, 10), // Return first 10 for brevity
        });
        break;
      }

      case "get_quotes": {
        const quotes = await zerodhaClient.getQuotes(args.symbols as string[]);
        result = JSON.stringify(quotes);
        break;
      }

      case "analyze_option_chain": {
        const optionChain = await zerodhaClient.getOptionChain(args.symbol as string);
        const analysis = analysisEngine.analyzeOptionChain(
          optionChain,
          args.spotPrice as number
        );
        result = JSON.stringify({
          symbol: args.symbol as string,
          spotPrice: args.spotPrice as number,
          analysis: analysis.slice(0, 5), // Return top 5 recommendations
          summary: {
            bullishCallCount: analysis.filter((a) => a.recommendation === "BUY").length,
            bearishCallCount: analysis.filter((a) => a.recommendation === "SELL").length,
            strongBuyCount: analysis.filter((a) => a.recommendation === "STRONG_BUY").length,
          },
        });
        break;
      }

      case "get_positions": {
        const positions = await zerodhaClient.getPositions();
        result = JSON.stringify({
          count: positions.length,
          positions: positions,
        });
        break;
      }

      case "get_portfolio_analysis": {
        const positions = await zerodhaClient.getPositions();
        const portfolio = analysisEngine.analyzePortfolio(positions);
        result = JSON.stringify(portfolio);
        break;
      }

      case "identify_trading_setups": {
        const optionChain = await zerodhaClient.getOptionChain(args.symbol as string);
        const setups = analysisEngine.identifySetups(
          optionChain,
          args.spotPrice as number
        );
        result = JSON.stringify({
          symbol: args.symbol,
          setups: setups,
          message: setups.length > 0 
            ? `Found ${setups.length} potential trading setups`
            : "No setups identified with current data",
        });
        break;
      }

      case "place_order": {
        const orderId = await zerodhaClient.placeOrder(
          args.symbol as string,
          args.quantity as number,
          args.price as number,
          args.side as "BUY" | "SELL",
          args.orderType as "MARKET" | "LIMIT" | "STOP"
        );
        result = JSON.stringify({
          status: "SUCCESS",
          orderId: orderId,
          message: `${args.side as string} order placed for ${args.quantity as number} units of ${args.symbol as string}`,
        });
        break;
      }

      case "search_instrument": {
        const instruments = await zerodhaClient.searchInstrument(args.query as string);
        result = JSON.stringify({
          query: args.query as string,
          count: instruments.length,
          instruments: instruments.slice(0, 10),
        });
        break;
      }

      case "calculate_breakeven": {
        const breakeven = analysisEngine.calculateBreakeven(
          args.strikePrice as number,
          args.premium as number,
          args.optionType as "CE" | "PE"
        );
        result = JSON.stringify({
          strikePrice: args.strikePrice as number,
          premium: args.premium as number,
          optionType: args.optionType as string,
          breakeven: breakeven,
          profitZone:
            args.optionType === "CE"
              ? `Above ${breakeven}`
              : `Below ${breakeven}`,
        });
        break;
      }

      default:
        return {
          content: [
            {
              type: "text",
              text: `Unknown tool: ${name}`,
            } as TextContent,
          ],
          isError: true,
        };
    }

    return {
      content: [
        {
          type: "text",
          text: result,
        } as TextContent,
      ],
    };
  } catch (error) {
    logger.error(`Error executing tool: ${error}`);
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error occurred";

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({
            error: errorMessage,
            details: error instanceof Error ? error.stack : "No stack trace",
          }),
        },
      ],
      isError: true,
    };
  }
});

// Start the server
const PORT = process.env.MCP_SERVER_PORT || 3000;

async function main() {
  logger.info("Starting Zerodha Option Analysis MCP Server");
  logger.info(`Server will run on port ${PORT}`);

  const transport = new StdioServerTransport();
  await server.connect(transport);
  logger.info("Server connected to stdio transport");

  logger.info("Server is running and ready to accept requests");
}

main().catch((error) => {
  logger.error(`Fatal error: ${error}`);
  process.exit(1);
});
