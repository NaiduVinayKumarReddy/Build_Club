// Loaded into the test server only: requests for Razorpay go to the stand-in of the test instead
import http from "node:http";
import https from "node:https";

const real = https.request;
https.request = function request(options, done) {
  if ((options.hostname ?? options.host) !== "api.razorpay.com") return real.apply(https, arguments);
  const port = process.env.RAZORPAY_STUB_PORT;
  return http.request(
    { ...options, protocol: "http:", hostname: "127.0.0.1", host: "127.0.0.1", port, agent: undefined, agents: undefined },
    done
  );
};
