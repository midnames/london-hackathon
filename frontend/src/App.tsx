import { BrowserRouter, Route, Routes } from "react-router-dom";
import { MidnightMeshProvider } from "@meshsdk/midnight-react";
import * as pino from "pino";
import { MainLayout } from "./layouts/layout";
import { Home } from "./pages/home/";
import { WalletUI } from "./pages/wallet-ui";
import { ThemeProvider } from "./components/theme-provider";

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
        <BrowserRouter basename="/">
          <Routes>
            <Route element={<MainLayout />}>
              <Route path="/" element={<Home />} />
              <Route path="/wallet-ui" element={<WalletUI />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </MidnightMeshProvider>
    </ThemeProvider>
  );
}

export default App;
