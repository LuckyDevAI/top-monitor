ALTER TABLE public.support_messages
  ADD COLUMN IF NOT EXISTS server_generated BOOLEAN NOT NULL DEFAULT false;

DROP POLICY IF EXISTS "Users manage own support messages" ON public.support_messages;

CREATE POLICY "Users can view own support messages"
  ON public.support_messages FOR SELECT TO authenticated
  USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.support_threads t
      WHERE t.id = support_messages.thread_id
        AND t.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can insert own user messages"
  ON public.support_messages FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND role = 'user'
    AND server_generated = false
    AND EXISTS (
      SELECT 1 FROM public.support_threads t
      WHERE t.id = support_messages.thread_id
        AND t.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update own user messages"
  ON public.support_messages FOR UPDATE TO authenticated
  USING (
    auth.uid() = user_id
    AND role = 'user'
    AND server_generated = false
    AND EXISTS (
      SELECT 1 FROM public.support_threads t
      WHERE t.id = support_messages.thread_id
        AND t.user_id = auth.uid()
    )
  )
  WITH CHECK (
    auth.uid() = user_id
    AND role = 'user'
    AND server_generated = false
    AND EXISTS (
      SELECT 1 FROM public.support_threads t
      WHERE t.id = support_messages.thread_id
        AND t.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete own support messages"
  ON public.support_messages FOR DELETE TO authenticated
  USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1 FROM public.support_threads t
      WHERE t.id = support_messages.thread_id
        AND t.user_id = auth.uid()
    )
  );

COMMENT ON COLUMN public.support_messages.server_generated IS
  'True only for assistant messages written by the trusted server; never accepted from authenticated clients.';