import { createClient } from "@/lib/supabase/server";

export type HandshakeStatus = {
  pickupConfirmedAt: string | null;
  deliveryConfirmedAt: string | null;
};

export async function loadHandshakeStatus(requestId: string): Promise<HandshakeStatus> {
  try {
    const supabase = await createClient();
    const { data } = await supabase.rpc("handshake_status", { _request_id: requestId });
    const row = Array.isArray(data) ? data[0] : null;
    return {
      pickupConfirmedAt: row?.pickup_confirmed_at ?? null,
      deliveryConfirmedAt: row?.delivery_confirmed_at ?? null,
    };
  } catch {
    return { pickupConfirmedAt: null, deliveryConfirmedAt: null };
  }
}
