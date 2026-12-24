// Demo fixtures standing in for the retailer's order system. Server only: never
// import this from a client component, or every order ships to every browser.
export const customers = [
  {
    id: "cust_maya",
    name: "Maya",
    about: "Weekend walker, three orders",
    orders: [
      { id: "WF-10482", date: "2026-10-03", status: "delivered", productIds: ["fellside-mid-gtx", "fellpath-walking-socks-2-pack"] },
      { id: "WF-10911", date: "2026-11-14", status: "delivered", productIds: ["bracken-fleece-midlayer"] },
      { id: "WF-11037", date: "2026-11-29", status: "returned", productIds: ["ridgeway-38l-pack"] },
    ],
  },
  {
    id: "cust_tom",
    name: "Tom",
    about: "Wild camper, one order",
    orders: [
      { id: "WF-10765", date: "2026-10-27", status: "delivered", productIds: ["bothy-2p-tent", "dawnline-rechargeable-headtorch"] },
    ],
  },
] as const;
