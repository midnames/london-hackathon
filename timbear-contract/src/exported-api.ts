import type { PublicDataProvider } from "@midnight-ntwrk/midnight-js-types";
import {
  getNetworkId,
  getZswapNetworkId,
  NetworkId,
} from "@midnight-ntwrk/midnight-js-network-id";
import { ShieldedCoinPublicKey } from "@midnight-ntwrk/wallet-sdk-address-format";
import { ledger } from "../managed/index.js";
import { formatContractAddress } from "./utils/address.js";
import { normalizeDomain, parseFullDomain } from "./utils/domain.js";
import type { DomainInfo, DomainSettings, DomainProfileData } from "./types.js";
import { Result, success, failure, wrapAsync, chain } from "./results.js";
import {
  NetworkError,
  ContractNotFoundError,
  DomainNotFoundError,
  InvalidDomainError,
  ProviderError,
} from "./errors.js";
import { getDefaultProvider } from "./provider.js";

const TLD = "night";
export const TESTNET_TLD_ADDRESS =
  "020052aede08543674d1f87abed9502ac9d85b2bc669eae308e7fee7c8a9913b099c";

function getDefaultTldAddress(): string {
  const currentNetwork = getNetworkId();
  switch (currentNetwork) {
    case NetworkId.TestNet:
      return TESTNET_TLD_ADDRESS;
    default:
      throw new Error(
        "Provide an address to use the resolver on a Standalone Network."
      );
  }
}

function getTargetFromLedger(
  contractLedger: ReturnType<typeof ledger>
): string {
  const target = contractLedger.DOMAIN_TARGET;
  if (target.is_left) {
    const coinPublicKey = new ShieldedCoinPublicKey(
      Buffer.from(target.left.bytes)
    );
    return ShieldedCoinPublicKey.codec
      .encode(getZswapNetworkId(), coinPublicKey)
      .asString();
  } else {
    return formatContractAddress(target.right.bytes);
  }
}

async function queryContractStateSafely(
  publicDataProvider: PublicDataProvider,
  contractAddress: string
): Promise<Result<any>> {
  return wrapAsync(async () => {
    const contractState = await publicDataProvider.queryContractState(
      contractAddress
    );
    if (contractState == null) {
      throw new ContractNotFoundError(contractAddress, undefined);
    }
    return contractState;
  });
}

async function traverseDomainHierarchy(
  publicDataProvider: PublicDataProvider,
  fullDomain: string,
  returnFinalTarget: boolean = false
): Promise<Result<string>> {
  try {
    const tldAddress = getDefaultTldAddress();
    const domainParts = fullDomain.split(".");
    const traversalParts = domainParts.slice(0, -1).reverse();

    let currentResolver = tldAddress;

    // If we're resolving the TLD itself and want the target
    if (traversalParts.length === 0) {
      if (returnFinalTarget) {
        const contractStateResult = await queryContractStateSafely(
          publicDataProvider,
          currentResolver
        );
        if (!contractStateResult.success)
          return failure(contractStateResult.error);
        const contractLedger = ledger(contractStateResult.data.data);
        return success(getTargetFromLedger(contractLedger));
      }
      return success(tldAddress);
    }

    // Traverse the domain hierarchy
    for (const part of traversalParts) {
      const contractStateResult = await queryContractStateSafely(
        publicDataProvider,
        currentResolver
      );
      if (!contractStateResult.success) {
        return failure(contractStateResult.error);
      }
      const contractLedger = ledger(contractStateResult.data.data);
      if (!contractLedger.domains.member(part)) {
        return failure(new DomainNotFoundError(`${part} in ${fullDomain}`));
      }
      const domainData = contractLedger.domains.lookup(part);
      const resolverBytes = domainData.resolver.bytes;
      currentResolver = formatContractAddress(resolverBytes);
    }

    // Return either the final resolver address or the target it points to
    if (returnFinalTarget) {
      const finalContractStateResult = await queryContractStateSafely(
        publicDataProvider,
        currentResolver
      );
      if (!finalContractStateResult.success)
        return failure(finalContractStateResult.error);
      const finalLedger = ledger(finalContractStateResult.data.data);
      return success(getTargetFromLedger(finalLedger));
    }

    return success(currentResolver);
  } catch (error) {
    return failure(
      new NetworkError(
        `Failed to traverse domain hierarchy: ${
          error instanceof Error ? error.message : String(error)
        }`,
        error
      )
    );
  }
}

async function getResolverAddress(
  publicDataProvider: PublicDataProvider,
  fullDomain: string
): Promise<Result<string>> {
  return traverseDomainHierarchy(publicDataProvider, fullDomain, false);
}

export async function resolveDomain(
  domain: string,
  options: { provider?: PublicDataProvider; tldAddress?: string } = {}
): Promise<Result<string>> {
  // Simple validation
  const normalized = normalizeDomain(domain);
  if (!normalized.endsWith(".night")) {
    return failure(
      new InvalidDomainError(domain, "Domain must end with .night", undefined)
    );
  }

  // Use the simple wrapper
  return wrapAsync(async () => {
    const result = await traverseDomainHierarchy(
      options.provider || getDefaultProvider(),
      normalized,
      true
    );
    if (!result.success) {
      throw result.error;
    }
    return result.data;
  });
}

// ?
async function getDomainInfoInContract(
  contractAddress: string,
  domainName: string,
  options: { provider?: PublicDataProvider } = {}
): Promise<Result<DomainInfo>> {
  const publicDataProvider = options.provider || getDefaultProvider();
  try {
    const contractStateResult = await queryContractStateSafely(
      publicDataProvider,
      contractAddress
    );
    if (!contractStateResult.success) return failure(contractStateResult.error);
    const contractLedger = ledger(contractStateResult.data.data);
    if (!contractLedger.domains.member(domainName)) {
      return failure(new DomainNotFoundError(domainName));
    }
    const domainData = contractLedger.domains.lookup(domainName);
    const ownerCoinPublicKey = new ShieldedCoinPublicKey(
      Buffer.from(domainData.owner.bytes)
    );
    const ownerAddress = ShieldedCoinPublicKey.codec
      .encode(getZswapNetworkId(), ownerCoinPublicKey)
      .asString();
    return success({
      owner: ownerAddress,
      resolver: formatContractAddress(domainData.resolver.bytes),
    });
  } catch (error) {
    return failure(
      new NetworkError(
        `Failed to get domain info: ${
          error instanceof Error ? error.message : String(error)
        }`,
        error
      )
    );
  }
}

export async function getDomainInfo(
  fullDomain: string,
  options: { provider?: PublicDataProvider } = {}
): Promise<Result<DomainInfo>> {
  const publicDataProvider = options.provider || getDefaultProvider();
  try {
    const normalizedDomain = normalizeDomain(fullDomain);
    const parsed = parseFullDomain(normalizedDomain);
    if (!parsed.isValid) {
      return failure(
        new InvalidDomainError(fullDomain, "Invalid domain format")
      );
    }
    const parentContractAddressResult = await getResolverAddress(
      publicDataProvider,
      parsed.parentDomainPath
    );
    if (!parentContractAddressResult.success)
      return failure(parentContractAddressResult.error);
    const infoResult = await getDomainInfoInContract(
      parentContractAddressResult.data,
      parsed.domainName,
      { provider: publicDataProvider }
    );
    if (!infoResult.success) return failure(infoResult.error);
    return success({
      ...infoResult.data,
      contractAddress: parentContractAddressResult.data,
    });
  } catch (error) {
    return failure(
      new NetworkError(
        `Failed to get domain info by resolving: ${
          error instanceof Error ? error.message : String(error)
        }`,
        error
      )
    );
  }
}

export async function getDomainFields(
  contractAddress: string,
  options: { provider?: PublicDataProvider } = {}
): Promise<Result<Map<string, string>>> {
  const publicDataProvider = options.provider || getDefaultProvider();
  try {
    const contractStateResult = await queryContractStateSafely(
      publicDataProvider,
      contractAddress
    );
    if (!contractStateResult.success) return failure(contractStateResult.error);
    const contractLedger = ledger(contractStateResult.data.data);
    const fields: Map<string, string> = new Map();
    for (const [key, value] of contractLedger.fields) fields.set(key, value);
    return success(fields);
  } catch (error) {
    return failure(
      new NetworkError(
        `Failed to get domain fields: ${
          error instanceof Error ? error.message : String(error)
        }`,
        error
      )
    );
  }
}

export async function getDomainSettings(
  contractAddress: string,
  options: { provider?: PublicDataProvider } = {}
): Promise<Result<DomainSettings>> {
  const publicDataProvider = options.provider || getDefaultProvider();
  try {
    const contractStateResult = await queryContractStateSafely(
      publicDataProvider,
      contractAddress
    );
    if (!contractStateResult.success) return failure(contractStateResult.error);
    const contractLedger = ledger(contractStateResult.data.data);
    return success({
      coinColor: contractLedger.COIN_COLOR,
      domainCost: contractLedger.DOMAIN_COST,
    });
  } catch (error) {
    return failure(
      new NetworkError(
        `Failed to get domain settings: ${
          error instanceof Error ? error.message : String(error)
        }`,
        error
      )
    );
  }
}

export async function getDomainProfile(
  fullDomain: string,
  options: { provider?: PublicDataProvider } = {}
): Promise<Result<DomainProfileData>> {
  const publicDataProvider = options.provider || getDefaultProvider();
  try {
    const normalized = normalizeDomain(fullDomain);
    const [resolvedTargetResult, infoResult] = await Promise.all([
      resolveDomain(normalized, { provider: publicDataProvider }),
      getDomainInfo(normalized, { provider: publicDataProvider }),
    ]);

    const resolvedTarget = resolvedTargetResult.success
      ? resolvedTargetResult.data
      : null;
    const info = infoResult.success ? infoResult.data : null;

    if (info && info.contractAddress) {
      const [fieldsResult, settingsResult] = await Promise.all([
        getDomainFields(info.resolver, { provider: publicDataProvider }),
        getDomainSettings(info.resolver, { provider: publicDataProvider }),
      ]);
      const fields = fieldsResult.success ? fieldsResult.data : new Map();
      const settings = settingsResult.success ? settingsResult.data : null;
      return success({
        fullDomain: normalized,
        resolvedTarget,
        info,
        fields,
        settings,
      });
    }
    return success({
      fullDomain: normalized,
      resolvedTarget,
      info,
      fields: new Map(),
      settings: null,
    });
  } catch (error) {
    return failure(
      new NetworkError(
        `Failed to get domain profile: ${
          error instanceof Error ? error.message : String(error)
        }`,
        error
      )
    );
  }
}
