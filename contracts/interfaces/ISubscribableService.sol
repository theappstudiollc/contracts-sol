// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title Interface for defining a subscribable service
/// @notice Interface for defining a subscribable service
interface ISubscribableService {
	/// @notice Returns the one-time price (in Wei) for access to all functions in a subscribable service
	function subscriptionPrice() external view returns (uint256);

	/// @notice Returns whether the subscriber at address is subscribed to the service
	/// @param subscriber The address for which the current subscription status is desired
	/// @return A bool declaring whether the `subscriber` address has a subscription to the service
	function isSubscribed(address subscriber) external view returns (bool);

	/// @notice Subscribes to the service, passing in the subscriptionPrice as payable
	/// @param subscriber The address that is allowed to make calls to the service
	function subscribe(address subscriber) external payable;
}
