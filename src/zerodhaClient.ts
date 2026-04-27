import axios, { AxiosInstance } from "axios";
import { Logger } from "winston";

export interface ZerodhaConfig {
  apiKey: string;
  accessToken: string;
  userId: string;
}

export interface OptionChainData {
  token: number;
  symbol: string;
  strikePrice: number;
  expiryDate: string;
  instrumentType: string;
  bid: number;
  ask: number;
  lastPrice: number;
  volume: number;
  openInterest: number;
  impliedVolatility?: number;
  greeks?: GreeksData;
}

export interface GreeksData {
  delta: number;
  gamma: number;
  theta: number;
  vega: number;
  rho: number;
}

export interface PositionData {
  instrument_token: number;
  tradingsymbol: string;
  quantity: number;
  buy_quantity: number;
  sell_quantity: number;
  average_price: number;
  close_price: number;
  pnl: number;
  pnl_percent: number;
  unrealised: number;
  realised: number;
}

export class ZerodhaAPIClient {
  private apiClient: AxiosInstance;
  private config: ZerodhaConfig;
  private baseURL = "https://api.kite.trade";
  private logger: Logger;

  constructor(config: ZerodhaConfig, logger: Logger) {
    this.config = config;
    this.logger = logger;

    this.apiClient = axios.create({
      baseURL: this.baseURL,
      headers: {
        "X-Kite-Version": "3",
        Authorization: `token ${config.apiKey}:${config.accessToken}`,
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors(): void {
    this.apiClient.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          this.logger.error("Unauthorized: Access token may have expired");
        }
        return Promise.reject(error);
      }
    );
  }

  async getOptionChain(symbol: string): Promise<OptionChainData[]> {
    try {
      this.logger.info(`Fetching option chain for ${symbol}`);
      const response = await this.apiClient.get(`/instruments?search=${symbol}`);
      return response.data.data || [];
    } catch (error) {
      this.logger.error(`Failed to fetch option chain for ${symbol}: ${error}`);
      throw error;
    }
  }

  async getQuotes(symbols: string[]): Promise<Record<string, any>> {
    try {
      this.logger.info(`Fetching quotes for ${symbols.join(", ")}`);
      const params = symbols.join(",");
      const response = await this.apiClient.get("/quote", { params: { i: params } });
      return response.data.data || {};
    } catch (error) {
      this.logger.error(`Failed to fetch quotes: ${error}`);
      throw error;
    }
  }

  async getPositions(): Promise<PositionData[]> {
    try {
      this.logger.info("Fetching current positions");
      const response = await this.apiClient.get("/portfolio/positions");
      return response.data.data.net || [];
    } catch (error) {
      this.logger.error(`Failed to fetch positions: ${error}`);
      throw error;
    }
  }

  async placeOrder(
    symbol: string,
    quantity: number,
    price: number,
    side: "BUY" | "SELL",
    orderType: "MARKET" | "LIMIT" | "STOP"
  ): Promise<string> {
    try {
      this.logger.info(
        `Placing ${side} order for ${symbol} - Qty: ${quantity}, Price: ${price}`
      );
      const response = await this.apiClient.post("/orders/regular", {
        tradingsymbol: symbol,
        quantity,
        price,
        side,
        order_type: orderType,
        exchange: "NFO",
        validity: "DAY",
      });
      return response.data.data.order_id;
    } catch (error) {
      this.logger.error(`Failed to place order: ${error}`);
      throw error;
    }
  }

  async getOrderStatus(orderId: string): Promise<any> {
    try {
      this.logger.info(`Fetching order status for ${orderId}`);
      const response = await this.apiClient.get(`/orders/${orderId}`);
      return response.data.data;
    } catch (error) {
      this.logger.error(`Failed to fetch order status: ${error}`);
      throw error;
    }
  }

  async cancelOrder(orderId: string): Promise<boolean> {
    try {
      this.logger.info(`Cancelling order ${orderId}`);
      await this.apiClient.delete(`/orders/${orderId}`);
      return true;
    } catch (error) {
      this.logger.error(`Failed to cancel order: ${error}`);
      throw error;
    }
  }

  async getHoldings(): Promise<any[]> {
    try {
      this.logger.info("Fetching holdings");
      const response = await this.apiClient.get("/portfolio/holdings");
      return response.data.data || [];
    } catch (error) {
      this.logger.error(`Failed to fetch holdings: ${error}`);
      throw error;
    }
  }

  async searchInstrument(query: string): Promise<any[]> {
    try {
      this.logger.info(`Searching instruments for ${query}`);
      const response = await this.apiClient.get("/instruments", {
        params: { search: query },
      });
      return response.data.data || [];
    } catch (error) {
      this.logger.error(`Failed to search instruments: ${error}`);
      throw error;
    }
  }
}
