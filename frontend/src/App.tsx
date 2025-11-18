import { BrowserRouter, Route, Routes } from "react-router-dom";
import { MidnightMeshProvider } from "@meshsdk/midnight-react";
import * as pino from "pino";
import { MainLayout } from "./layouts/layout";
import { Home } from "./pages/home/";
import { WalletUI } from "./pages/wallet-ui";
import { ThemeProvider } from "./components/theme-provider";
import { TimbearProvider } from "./modules/midnight/timbear-ui";
import { MarketTerminal } from "./pages/market-terminal";
import { ShadowBook } from "./pages/shadow-book";
import { RecentTrades } from "./pages/recent-trades";

export const logger = pino.pino({
  level: "trace",
});

// TODO: Uncomment and configure when deploying the timbear contract
// import { NetworkId, setNetworkId } from "@midnight-ntwrk/midnight-js-network-id";
// setNetworkId(NetworkId.Undeployed);
// const contractAddress = "YOUR_DEPLOYED_CONTRACT_ADDRESS_HERE";

function App() {
  return (
    <ThemeProvider defaultTheme="light" storageKey="vite-ui-theme">
      <MidnightMeshProvider logger={logger}>
        <TimbearProvider>
          <BrowserRouter basename="/">
            <Routes>
              <Route element={<MainLayout />}>
                <Route path="/" element={<Home />} />
                <Route path="/wallet-ui" element={<WalletUI />} />
                <Route path="/market/:marketId" element={<MarketTerminal />} />
                <Route path="/portfolio" element={<ShadowBook />} />
                <Route path="/tape" element={<RecentTrades />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </TimbearProvider>
      </MidnightMeshProvider>
    </ThemeProvider>
  );
}

export default App;
