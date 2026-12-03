--
-- PostgreSQL database dump
--

\restrict vhnbwzc0GDkb0moE7t8s8ADdajGuGZ4JQDwaghY2Rt8HocY29xCbJMGzAYkA6eR

-- Dumped from database version 17.12
-- Dumped by pg_dump version 17.12

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA public;


--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON SCHEMA public IS 'standard public schema';


--
-- Name: atualizar_data_modificacao(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.atualizar_data_modificacao() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.atualizado_em = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$;


--
-- Name: atualizar_data_modificacao_lista(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.atualizar_data_modificacao_lista() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
    NEW.atualizada_em = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: avaliacoes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.avaliacoes (
    id bigint NOT NULL,
    usuario_id bigint NOT NULL,
    filme_id bigint NOT NULL,
    nota numeric(2,1) NOT NULL,
    comentario character varying(1000),
    criado_em timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    atualizado_em timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT avaliacoes_nota_check CHECK (((nota >= 0.5) AND (nota <= 5.0) AND ((nota * (2)::numeric) = trunc((nota * (2)::numeric)))))
);


--
-- Name: avaliacoes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.avaliacoes ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.avaliacoes_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: diretores; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.diretores (
    id bigint NOT NULL,
    nome character varying(150) NOT NULL,
    ativo boolean DEFAULT true NOT NULL,
    CONSTRAINT diretores_nome_check
        CHECK (((nome)::text <> ''::text) AND ((nome)::text = btrim((nome)::text)))
);


--
-- Name: diretores_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.diretores ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.diretores_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: favoritos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.favoritos (
    id bigint NOT NULL,
    usuario_id bigint NOT NULL,
    filme_id bigint NOT NULL,
    criado_em timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: favoritos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.favoritos ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.favoritos_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: filme_genero; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.filme_genero (
    filme_id bigint NOT NULL,
    genero_id bigint NOT NULL
);


--
-- Name: filmes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.filmes (
    id bigint NOT NULL,
    diretor_id bigint NOT NULL,
    titulo character varying(200) NOT NULL,
    titulo_original character varying(200),
    sinopse text,
    data_lancamento date NOT NULL,
    duracao integer NOT NULL,
    poster_url character varying(500),
    ativo boolean DEFAULT true NOT NULL,
    criado_em timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    atualizado_em timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT filmes_duracao_check CHECK ((duracao > 0)),
    CONSTRAINT filmes_titulo_check CHECK ((((titulo)::text <> ''::text) AND ((titulo)::text = btrim((titulo)::text))))
);


--
-- Name: filmes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.filmes ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.filmes_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: generos; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.generos (
    id bigint NOT NULL,
    nome character varying(50) NOT NULL,
    ativo boolean DEFAULT true NOT NULL,
    criado_em timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    atualizado_em timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT generos_nome_check CHECK ((((nome)::text <> ''::text) AND ((nome)::text = btrim((nome)::text))))
);


--
-- Name: generos_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.generos ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.generos_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: historico_filmes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.historico_filmes (
    id bigint NOT NULL,
    usuario_id bigint NOT NULL,
    filme_id bigint NOT NULL,
    assistido_em timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: historico_filmes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.historico_filmes ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.historico_filmes_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: lista_filmes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.lista_filmes (
    id bigint NOT NULL,
    lista_id bigint NOT NULL,
    filme_id bigint NOT NULL,
    adicionado_em timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: lista_filmes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.lista_filmes ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.lista_filmes_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: listas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.listas (
    id bigint NOT NULL,
    usuario_id bigint NOT NULL,
    nome character varying(100) NOT NULL,
    descricao character varying(500),
    criada_em timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    atualizada_em timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    CONSTRAINT listas_nome_check CHECK ((((nome)::text <> ''::text) AND ((nome)::text = btrim((nome)::text))))
);


--
-- Name: listas_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.listas ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.listas_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: recuperacao_senhas; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.recuperacao_senhas (
    id bigint NOT NULL,
    usuario_id bigint NOT NULL,
    token_hash character varying(64) NOT NULL,
    expira_em timestamp with time zone NOT NULL,
    utilizado_em timestamp with time zone,
    criado_em timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL
);


--
-- Name: recuperacao_senhas_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.recuperacao_senhas ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.recuperacao_senhas_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: usuarios; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.usuarios (
    id bigint NOT NULL,
    nome character varying(100) NOT NULL,
    email character varying(255) NOT NULL,
    senha_hash character varying(255) NOT NULL,
    perfil character varying(10) DEFAULT 'USER'::character varying NOT NULL,
    ativo boolean DEFAULT true NOT NULL,
    avatar_url character varying(500),
    criado_em timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    atualizado_em timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL,
    token_version integer DEFAULT 0 NOT NULL,
    CONSTRAINT usuarios_email_check CHECK ((((email)::text <> ''::text) AND ((email)::text = btrim((email)::text)))),
    CONSTRAINT usuarios_nome_check CHECK ((((nome)::text <> ''::text) AND ((nome)::text = btrim((nome)::text)))),
    CONSTRAINT usuarios_perfil_check CHECK (((perfil)::text = ANY (ARRAY[('USER'::character varying)::text, ('ADMIN'::character varying)::text])))
);


--
-- Name: usuarios_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.usuarios ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.usuarios_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: avaliacoes avaliacoes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.avaliacoes
    ADD CONSTRAINT avaliacoes_pkey PRIMARY KEY (id);


--
-- Name: diretores diretores_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.diretores
    ADD CONSTRAINT diretores_pkey PRIMARY KEY (id);


--
-- Name: favoritos favoritos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.favoritos
    ADD CONSTRAINT favoritos_pkey PRIMARY KEY (id);


--
-- Name: filme_genero filme_genero_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.filme_genero
    ADD CONSTRAINT filme_genero_pkey PRIMARY KEY (filme_id, genero_id);


--
-- Name: filmes filmes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.filmes
    ADD CONSTRAINT filmes_pkey PRIMARY KEY (id);


--
-- Name: generos generos_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.generos
    ADD CONSTRAINT generos_pkey PRIMARY KEY (id);


--
-- Name: historico_filmes historico_filmes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.historico_filmes
    ADD CONSTRAINT historico_filmes_pkey PRIMARY KEY (id);


--
-- Name: lista_filmes lista_filmes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lista_filmes
    ADD CONSTRAINT lista_filmes_pkey PRIMARY KEY (id);


--
-- Name: listas listas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listas
    ADD CONSTRAINT listas_pkey PRIMARY KEY (id);


--
-- Name: recuperacao_senhas recuperacao_senhas_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recuperacao_senhas
    ADD CONSTRAINT recuperacao_senhas_pkey PRIMARY KEY (id);


--
-- Name: recuperacao_senhas recuperacao_senhas_token_hash_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recuperacao_senhas
    ADD CONSTRAINT recuperacao_senhas_token_hash_key UNIQUE (token_hash);


--
-- Name: avaliacoes uq_avaliacoes_usuario_filme; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.avaliacoes
    ADD CONSTRAINT uq_avaliacoes_usuario_filme UNIQUE (usuario_id, filme_id);


--
-- Name: favoritos uq_favoritos_usuario_filme; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.favoritos
    ADD CONSTRAINT uq_favoritos_usuario_filme UNIQUE (usuario_id, filme_id);


--
-- Name: historico_filmes uq_historico_usuario_filme; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.historico_filmes
    ADD CONSTRAINT uq_historico_usuario_filme UNIQUE (usuario_id, filme_id);


--
-- Name: lista_filmes uq_lista_filmes_lista_filme; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lista_filmes
    ADD CONSTRAINT uq_lista_filmes_lista_filme UNIQUE (lista_id, filme_id);


--
-- Name: usuarios usuarios_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.usuarios
    ADD CONSTRAINT usuarios_pkey PRIMARY KEY (id);


--
-- Name: idx_avaliacoes_filme; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_avaliacoes_filme ON public.avaliacoes USING btree (filme_id);


--
-- Name: idx_favoritos_filme; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_favoritos_filme ON public.favoritos USING btree (filme_id);


--
-- Name: idx_favoritos_usuario_data; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_favoritos_usuario_data ON public.favoritos USING btree (usuario_id, criado_em DESC);


--
-- Name: idx_filme_genero_genero; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_filme_genero_genero ON public.filme_genero USING btree (genero_id);


--
-- Name: idx_filmes_diretor; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_filmes_diretor ON public.filmes USING btree (diretor_id);


--
-- Name: idx_filmes_titulo; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_filmes_titulo ON public.filmes USING btree (titulo);


--
-- Name: idx_historico_filmes_filme; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_historico_filmes_filme ON public.historico_filmes USING btree (filme_id);


--
-- Name: idx_historico_usuario_data; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_historico_usuario_data ON public.historico_filmes USING btree (usuario_id, assistido_em DESC);


--
-- Name: idx_lista_filmes_filme; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_lista_filmes_filme ON public.lista_filmes USING btree (filme_id);


--
-- Name: idx_listas_usuario; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_listas_usuario ON public.listas USING btree (usuario_id);

--
-- Name: idx_recuperacao_senhas_usuario; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_recuperacao_senhas_usuario
ON public.recuperacao_senhas USING btree (usuario_id);


--
-- Name: uq_diretores_nome_normalizado; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_diretores_nome_normalizado ON public.diretores USING btree (lower(btrim((nome)::text)));


--
-- Name: uq_generos_nome_normalizado; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_generos_nome_normalizado ON public.generos USING btree (lower(btrim((nome)::text)));


--
-- Name: uq_listas_usuario_nome_normalizado; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_listas_usuario_nome_normalizado ON public.listas USING btree (usuario_id, lower(btrim((nome)::text)));


--
-- Name: uq_usuarios_email_normalizado; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX uq_usuarios_email_normalizado ON public.usuarios USING btree (lower(btrim((email)::text)));


--
-- Name: avaliacoes trg_avaliacoes_atualizado_em; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_avaliacoes_atualizado_em BEFORE UPDATE ON public.avaliacoes FOR EACH ROW EXECUTE FUNCTION public.atualizar_data_modificacao();


--
-- Name: filmes trg_filmes_atualizado_em; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_filmes_atualizado_em BEFORE UPDATE ON public.filmes FOR EACH ROW EXECUTE FUNCTION public.atualizar_data_modificacao();


--
-- Name: generos trg_generos_atualizado_em; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_generos_atualizado_em BEFORE UPDATE ON public.generos FOR EACH ROW EXECUTE FUNCTION public.atualizar_data_modificacao();


--
-- Name: listas trg_listas_atualizada_em; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_listas_atualizada_em BEFORE UPDATE ON public.listas FOR EACH ROW EXECUTE FUNCTION public.atualizar_data_modificacao_lista();


--
-- Name: usuarios trg_usuarios_atualizado_em; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_usuarios_atualizado_em BEFORE UPDATE ON public.usuarios FOR EACH ROW EXECUTE FUNCTION public.atualizar_data_modificacao();


--
-- Name: avaliacoes avaliacoes_filme_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.avaliacoes
    ADD CONSTRAINT avaliacoes_filme_id_fkey FOREIGN KEY (filme_id) REFERENCES public.filmes(id) ON DELETE RESTRICT;


--
-- Name: avaliacoes avaliacoes_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.avaliacoes
    ADD CONSTRAINT avaliacoes_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE RESTRICT;


--
-- Name: favoritos favoritos_filme_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.favoritos
    ADD CONSTRAINT favoritos_filme_id_fkey FOREIGN KEY (filme_id) REFERENCES public.filmes(id) ON DELETE RESTRICT;


--
-- Name: favoritos favoritos_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.favoritos
    ADD CONSTRAINT favoritos_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE RESTRICT;


--
-- Name: filme_genero filme_genero_filme_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.filme_genero
    ADD CONSTRAINT filme_genero_filme_id_fkey FOREIGN KEY (filme_id) REFERENCES public.filmes(id) ON DELETE RESTRICT;


--
-- Name: filme_genero filme_genero_genero_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.filme_genero
    ADD CONSTRAINT filme_genero_genero_id_fkey FOREIGN KEY (genero_id) REFERENCES public.generos(id) ON DELETE RESTRICT;


--
-- Name: filmes filmes_diretor_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.filmes
    ADD CONSTRAINT filmes_diretor_id_fkey FOREIGN KEY (diretor_id) REFERENCES public.diretores(id) ON DELETE RESTRICT;


--
-- Name: recuperacao_senhas fk_recuperacao_usuario; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.recuperacao_senhas
    ADD CONSTRAINT fk_recuperacao_usuario FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE CASCADE;


--
-- Name: historico_filmes historico_filmes_filme_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.historico_filmes
    ADD CONSTRAINT historico_filmes_filme_id_fkey FOREIGN KEY (filme_id) REFERENCES public.filmes(id) ON DELETE RESTRICT;


--
-- Name: historico_filmes historico_filmes_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.historico_filmes
    ADD CONSTRAINT historico_filmes_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE RESTRICT;


--
-- Name: lista_filmes lista_filmes_filme_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lista_filmes
    ADD CONSTRAINT lista_filmes_filme_id_fkey FOREIGN KEY (filme_id) REFERENCES public.filmes(id) ON DELETE RESTRICT;


--
-- Name: lista_filmes lista_filmes_lista_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.lista_filmes
    ADD CONSTRAINT lista_filmes_lista_id_fkey FOREIGN KEY (lista_id) REFERENCES public.listas(id) ON DELETE CASCADE;


--
-- Name: listas listas_usuario_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.listas
    ADD CONSTRAINT listas_usuario_id_fkey FOREIGN KEY (usuario_id) REFERENCES public.usuarios(id) ON DELETE RESTRICT;


--
-- PostgreSQL database dump complete
--

\unrestrict vhnbwzc0GDkb0moE7t8s8ADdajGuGZ4JQDwaghY2Rt8HocY29xCbJMGzAYkA6eR
