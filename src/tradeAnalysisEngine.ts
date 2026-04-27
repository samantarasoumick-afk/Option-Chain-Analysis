import { Logger } from "winston";
import { OptionChainData, PositionData, GreeksData } from "./zerodhaClient";

export interface TradeAnalysis {
  symbol: string;
  currentPrice: number;
  strikePrice: number;
  expiryDaysToGo: number;
  greeks: GreeksData;
  supportResistance: {
    support: number;
    resistance: number;
  };
  riskRewardRatio: number;
  recommendation: string;
}

export interface PortfolioAnalysis {
  totalValue: number;
  totalGainLoss: number;
  gainLossPercent: number;
  positions: PositionData[];
  riskMetrics: {
    maxLoss: number;
    maxGain: number;
    riskRewardRatio: number;
  };
}

export class TradeAnalysisEngine {
  private logger: Logger;

  constructor(logger: Logger) {
    this.logger = logger;
  }

  analyzeOptionChain(
    optionData: OptionChainData[],
    currentSpotPrice: number
  ): TradeAnalysis[] {
    return optionData.map((option) => {
      const analysis = this.performIndividualAnalysis(
        option,
        currentSpotPrice
      );
      return analysis;
    });
  }

  private performIndividualAnalysis(
    option: OptionChainData,
    spotPrice: number
  ): TradeAnalysis {
    const moneyness =
      option.instrumentType === "CE"
        ? spotPrice - option.strikePrice
        : option.strikePrice - spotPrice;
    const isITM = moneyness > 0;
    const isATM = Math.abs(moneyness) < spotPrice * 0.01; // Within 1% of spot

    let recommendation = "NEUTRAL";

    if (option.impliedVolatility && option.impliedVolatility > 50) {
      recommendation = isITM ? "SELL" : "BUY";
    } else if (option.impliedVolatility && option.impliedVolatility < 20) {
      recommendation = isITM ? "BUY" : "SELL";
    }

    if (isATM && option.openInterest > 10000) {
      recommendation = "STRONG_BUY"; // ATM with high volume is liquid
    }

    const greeks = option.greeks || this.calculateGreeks(option, spotPrice);

    return {
      symbol: option.symbol,
      currentPrice: option.lastPrice,
      strikePrice: option.strikePrice,
      expiryDaysToGo: this.calculateDaysToExpiry(option.expiryDate),
      greeks,
      supportResistance: this.calculateSupportResistance(
        spotPrice,
        option.strikePrice
      ),
      riskRewardRatio: this.calculateRiskReward(option),
      recommendation,
    };
  }

  private calculateGreeks(option: OptionChainData, spotPrice: number): GreeksData {
    // Simplified Greeks calculation (use Black-Scholes for production)
    const moneyness = option.instrumentType === "CE" 
      ? spotPrice / option.strikePrice 
      : option.strikePrice / spotPrice;
    
    return {
      delta: this.estimateDelta(moneyness, option.instrumentType),
      gamma: Math.random() * 0.1, // Placeholder
      theta: -0.05, // Daily theta decay
      vega: 0.1 * (option.impliedVolatility || 30) / 100,
      rho: 0.01,
    };
  }

  private estimateDelta(moneyness: number, type: string): number {
    // Simple delta estimation
    const baseDelta = Math.min(Math.max(Math.log(moneyness) * 0.4, -1), 1);
    return type === "CE" ? Math.max(0.01, baseDelta) : Math.min(-0.01, baseDelta);
  }

  private calculateDaysToExpiry(expiryDate: string): number {
    const today = new Date();
    const expiry = new Date(expiryDate);
    const diffTime = expiry.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return Math.max(0, diffDays);
  }

  private calculateSupportResistance(
    spotPrice: number,
    strikePrice: number
  ): { support: number; resistance: number } {
    const range = spotPrice * 0.02; // 2% range
    return {
      support: spotPrice - range,
      resistance: spotPrice + range,
    };
  }

  private calculateRiskReward(option: OptionChainData): number {
    if (option.bid === 0) return 0;
    return (option.ask - option.bid) / option.bid;
  }

  analyzePortfolio(positions: PositionData[]): PortfolioAnalysis {
    let totalValue = 0;
    let totalGainLoss = 0;

    positions.forEach((pos) => {
      const positionValue = pos.quantity * pos.close_price;
      totalValue += positionValue;
      totalGainLoss += pos.pnl;
    });

    const gainLossPercent =
      totalValue > 0 ? (totalGainLoss / totalValue) * 100 : 0;

    const riskMetrics = this.calculateRiskMetrics(positions);

    return {
      totalValue,
      totalGainLoss,
      gainLossPercent,
      positions,
      riskMetrics,
    };
  }

  private calculateRiskMetrics(positions: PositionData[]): {
    maxLoss: number;
    maxGain: number;
    riskRewardRatio: number;
  } {
    let maxLoss = 0;
    let maxGain = 0;

    positions.forEach((pos) => {
      const pnl = pos.pnl;
      if (pnl < 0) maxLoss += Math.abs(pnl);
      else maxGain += pnl;
    });

    return {
      maxLoss,
      maxGain,
      riskRewardRatio: maxLoss > 0 ? maxGain / maxLoss : 0,
    };
  }

  calculateBreakeven(strikePrice: number, premium: number, type: "CE" | "PE"): number {
    if (type === "CE") {
      return strikePrice + premium;
    } else {
      return strikePrice - premium;
    }
  }

  identifySetups(
    optionData: OptionChainData[],
    spotPrice: number
  ): Record<string, any>[] {
    const setups: Record<string, any>[] = [];

    // Iron Condor Setup
    const callSpreads = this.identifyCallSpreads(optionData, spotPrice);
    if (callSpreads) setups.push(callSpreads);

    // Straddle Setup
    const straddles = this.identifyStraddles(optionData, spotPrice);
    if (straddles) setups.push(straddles);

    // Butterfly Setup
    const butterflies = this.identifyButterflies(optionData, spotPrice);
    if (butterflies) setups.push(butterflies);

    return setups;
  }

  private identifyCallSpreads(
    options: OptionChainData[],
    spotPrice: number
  ): Record<string, any> | null {
    const calls = options.filter((o) => o.instrumentType === "CE");
    if (calls.length < 2) return null;

    const atmCall = calls.reduce((prev, curr) =>
      Math.abs(curr.strikePrice - spotPrice) <
      Math.abs(prev.strikePrice - spotPrice)
        ? curr
        : prev
    );

    const upperCall = calls.find(
      (c) => c.strikePrice > atmCall.strikePrice && c.strikePrice <= spotPrice * 1.05
    );

    if (!upperCall) return null;

    return {
      name: "Call Spread",
      longCall: atmCall.strikePrice,
      shortCall: upperCall.strikePrice,
      maxProfit: (upperCall.bid - atmCall.ask) * 100,
      maxLoss: (atmCall.strikePrice - upperCall.strikePrice - (upperCall.bid - atmCall.ask)) * 100,
    };
  }

  private identifyStraddles(
    options: OptionChainData[],
    spotPrice: number
  ): Record<string, any> | null {
    const calls = options.filter((o) => o.instrumentType === "CE");
    const puts = options.filter((o) => o.instrumentType === "PE");

    const atmRange = spotPrice * 0.01;
    const atmCall = calls.find(
      (c) => Math.abs(c.strikePrice - spotPrice) < atmRange
    );
    const atmPut = puts.find((p) => Math.abs(p.strikePrice - spotPrice) < atmRange);

    if (!atmCall || !atmPut) return null;

    return {
      name: "ATM Straddle",
      strikePrice: atmCall.strikePrice,
      callPremium: atmCall.ask,
      putPremium: atmPut.ask,
      totalCost: (atmCall.ask + atmPut.ask) * 100,
      bestFor: "High volatility expected",
    };
  }

  private identifyButterflies(
    options: OptionChainData[],
    spotPrice: number
  ): Record<string, any> | null {
    const calls = options.filter((o) => o.instrumentType === "CE");
    if (calls.length < 3) return null;

    const lowerCall = calls.find(
      (c) => c.strikePrice < spotPrice && c.strikePrice > spotPrice * 0.95
    );
    const middleCall = calls.find(
      (c) => Math.abs(c.strikePrice - spotPrice) < spotPrice * 0.01
    );
    const upperCall = calls.find(
      (c) => c.strikePrice > spotPrice && c.strikePrice < spotPrice * 1.05
    );

    if (!lowerCall || !middleCall || !upperCall) return null;

    return {
      name: "Call Butterfly",
      lowerStrike: lowerCall.strikePrice,
      middleStrike: middleCall.strikePrice,
      upperStrike: upperCall.strikePrice,
      maxProfit: (upperCall.strikePrice - middleCall.strikePrice - (lowerCall.ask - (middleCall.ask * 2) + upperCall.bid)) * 100,
      credit: (lowerCall.ask - (middleCall.ask * 2) + upperCall.bid) * 100,
    };
  }
}
