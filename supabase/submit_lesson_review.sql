-- Aprender+ · Avaliação de aula pelo aluno
-- Rode este arquivo no Supabase > SQL Editor (uma vez).
--
-- Por que existe: rating, reviews e testimonials em "profiles" são protegidos
-- pelo trigger profiles_protect, então o aluno não pode alterá-los direto.
-- Esta função roda com SECURITY DEFINER, valida que a aula é do aluno logado,
-- está concluída e ainda não foi avaliada, e só então atualiza a nota do tutor.
--
-- IMPORTANTE: se a função protect_profile() bloquear a alteração mesmo dentro
-- desta função (por exemplo, se ela checar auth.uid()/is_admin() em vez do
-- papel do banco), libere-a quando a configuração abaixo estiver ativa:
--     if current_setting('app.trusted_update', true) = 'on' then return new; end if;
-- (essa linha vai no início do corpo de protect_profile()).

create or replace function public.submit_lesson_review(
  p_lesson_id uuid,
  p_stars int,
  p_text text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  l public.lessons%rowtype;
  v_author text;
  v_text text := nullif(trim(coalesce(p_text, '')), '');
begin
  if auth.uid() is null then
    raise exception 'Faça login para avaliar.';
  end if;

  if p_stars is null or p_stars < 1 or p_stars > 5 then
    raise exception 'A nota deve ser de 1 a 5.';
  end if;

  select * into l from public.lessons where id = p_lesson_id for update;

  if not found or l.student_id <> auth.uid() then
    raise exception 'Aula não encontrada.';
  end if;

  if l.status <> 'concluida' then
    raise exception 'Só é possível avaliar aulas concluídas.';
  end if;

  if coalesce(l.rated, false) then
    raise exception 'Esta aula já foi avaliada.';
  end if;

  select name into v_author from public.profiles where id = auth.uid();
  -- "Maria Souza" -> "Maria S."
  v_author := split_part(coalesce(v_author, 'Aluno'), ' ', 1) ||
    case when position(' ' in coalesce(v_author, '')) > 0
      then ' ' || left(regexp_replace(v_author, '^.* ', ''), 1) || '.'
      else '' end;

  update public.lessons set rated = true where id = l.id;

  perform set_config('app.trusted_update', 'on', true);

  update public.profiles set
    rating = round(((coalesce(rating, 0) * coalesce(reviews, 0) + p_stars)::numeric
                    / (coalesce(reviews, 0) + 1)), 1),
    reviews = coalesce(reviews, 0) + 1,
    testimonials = case
      when v_text is null then testimonials
      else jsonb_build_array(jsonb_build_object('author', v_author, 'text', v_text, 'stars', p_stars))
           || coalesce(testimonials::jsonb, '[]'::jsonb)
    end
  where id = l.tutor_id;

  perform set_config('app.trusted_update', 'off', true);
end;
$$;

revoke all on function public.submit_lesson_review(uuid, int, text) from public, anon;
grant execute on function public.submit_lesson_review(uuid, int, text) to authenticated;
