import Pusher from "pusher-js";

type Authorize = (
  params: { socketId: string; channelName: string },
  callback: (error: Error | null, data: { auth: string } | null) => void,
) => void;

let authorize: Authorize | null = null;

/**
 * Who signs a private channel join, such as your chat channel. Set once
 * you're signed in (features/chat/realtime), cleared when you leave.
 */
export function setChannelAuthorizer(handler: Authorize | null) {
  authorize = handler;
}

const pusherClient = new Pusher(process.env.NEXT_PUBLIC_PUSHER_APP_KEY!, {
  cluster: process.env.NEXT_PUBLIC_PUSHER_CLUSTER!,
  channelAuthorization: {
    // Unused: the handler below asks the API, with your sign-in.
    transport: "ajax",
    endpoint: "/api/chat/realtime/auth",
    customHandler: (params, callback) =>
      authorize ? authorize(params, callback) : callback(new Error("Not signed in"), null),
  },
});

export default pusherClient;
