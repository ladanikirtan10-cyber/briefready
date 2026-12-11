import { ExampleRequest } from "./types";

export const EXAMPLE_REQUESTS: ExampleRequest[] = [
  {
    id: "business-website",
    label: "Business Website",
    projectType: "website",
    channel: "WhatsApp",
    title: "Bakery & Cafe Website",
    text: `Hi, we need a modern website for our bakery quickly. It should show our menu and have a contact form. We'll send photos and our logo by Friday. Budget around 15k. We don't need a blog or user login right now, maybe phase 2 if budget allows.`,
  },
  {
    id: "ecommerce-platform",
    label: "E-Commerce Platform",
    projectType: "ecommerce",
    channel: "Email",
    title: "Artisan Skincare Store",
    text: `Hello team, looking to create an attractive e-commerce website for our handmade skincare brand. Customers should be able to browse products by skin type, add to cart, and pay online. Need it launched before March 20, 2027. We have around 35 SKUs with size variants and will provide product descriptions. Make checkout super fast and user-friendly. Not sure about shipping rates yet.`,
  },
  {
    id: "mobile-application",
    label: "Mobile Application",
    projectType: "mobile_app",
    channel: "Slack / Chat",
    title: "Fitness Coaching App",
    text: `I need an app for my fitness coaching business. Clients should log workouts, track daily steps, and message me directly. Needs to work on iOS and Android with push notifications for workout reminders. Please make the UI clean, simple and professional ASAP. Do not include video calling or payment subscriptions in v1. Let me know what else you need from me.`,
  },
];
