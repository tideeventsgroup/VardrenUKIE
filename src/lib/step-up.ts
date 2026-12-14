/**
 * Step-up confirmation. When the server asks for a PIN before a sensitive administrative action, the client calls
 * requestStepUp(); the secure-access component listens for the event, asks for the PIN and settles the promise.
 */
export type StepUpRequest = { resolve: () => void; reject: (error: Error) => void };

export function requestStepUp(): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    let handled = false;
    const request: StepUpRequest & { handled: () => void } = { resolve, reject, handled: () => { handled = true; } };
    window.dispatchEvent(new CustomEvent("vardren:step-up", { detail: request }));
    if (!handled) reject(new Error("Confirmation is not available on this screen."));
  });
}
