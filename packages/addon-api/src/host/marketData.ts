/**
 * Client for the market data routes of the Market Data Core addon.
 * Calls fail with an HTTP error when that addon is not installed or the user lacks access.
 */

export interface MarketDataSearchItem {
  symbol?: string;
  name?: string;
  [key: string]: unknown;
}

export interface MarketDataSearchResult {
  bestMatches?: MarketDataSearchItem[];
  [key: string]: unknown;
}

/** ISO dates (`YYYY-MM-DD`); `month` is `YYYY-MM` for intraday history. */
export interface MarketDataDateRangeQuery {
  startDate?: string;
  endDate?: string | null;
  month?: string;
}

export type MarketTechnicalIndicator = 'BBANDS' | 'MACD';

export interface MarketIndicatorQuery {
  indicator: MarketTechnicalIndicator;
  interval?: string;
  seriesType?: 'close' | 'open' | 'high' | 'low';
  month?: string;
  timePeriod?: number;
  provider?: string;
}

export interface MarketDataConnectorOption {
  type: string;
  displayName: string;
  jobs: string[];
}

export interface MarketDataConnectorList {
  defaultType: string | null;
  connectors: MarketDataConnectorOption[];
}

/** `provider` picks a connector; leave it out for the tenant's default connector. */
export interface MarketDataApi {
  getDaily(
    symbol: string,
    provider?: string,
    refresh?: boolean,
    range?: MarketDataDateRangeQuery
  ): Promise<unknown>;
  getIntraday(
    symbol: string,
    interval?: string,
    provider?: string,
    refresh?: boolean,
    outputsize?: 'compact' | 'full',
    range?: MarketDataDateRangeQuery
  ): Promise<unknown>;
  getQuote(symbol: string, provider?: string): Promise<unknown>;
  getNews(symbol: string, provider?: string): Promise<unknown>;
  search(
    keywords: string,
    provider?: string
  ): Promise<MarketDataSearchResult | MarketDataSearchItem[]>;
  getProfile(symbol: string, provider?: string): Promise<unknown>;
  getIndicator(symbol: string, indicator: MarketIndicatorQuery): Promise<unknown>;
  /** Enabled market data connectors, for pickers. */
  listConnectors(): Promise<MarketDataConnectorList>;
  getDefaultConnector(): Promise<string | null>;
}

export declare const marketDataAPI: MarketDataApi;
