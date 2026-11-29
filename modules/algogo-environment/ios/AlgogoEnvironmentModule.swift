import ExpoModulesCore
import StoreKit

public class AlgogoEnvironmentModule: Module {
  public func definition() -> ModuleDefinition {
    Name("AlgogoEnvironment")

    // True when this install came from TestFlight. App Store installs carry a
    // production receipt; TestFlight (and App Review) installs carry a
    // sandbox one. The receipt path says which, offline and without any
    // prompt. AppTransaction is the fallback for when no receipt path exists.
    AsyncFunction("isTestFlightAsync") { () async -> Bool in
      if let url = Bundle.main.appStoreReceiptURL {
        let sandbox = url.lastPathComponent == "sandboxReceipt"
        NSLog("[AlgogoEnvironment] receipt %@ -> TestFlight %@", url.lastPathComponent, sandbox ? "yes" : "no")
        return sandbox
      }
      if #available(iOS 16.0, *) {
        if let result = try? await AppTransaction.shared, case .verified(let transaction) = result {
          return transaction.environment == .sandbox
        }
      }
      return false
    }
  }
}
