import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: "https://372d8a22e87a0b60880dd10f7fd54201@o4512650862526464.ingest.us.sentry.io/4512650976821248",
  enabled: process.env.NODE_ENV === "production",
  environment: process.env.NODE_ENV,
  dataCollection: {
    userInfo: false,
  },
});

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
