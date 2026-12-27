--
-- PostgreSQL database dump
--

\restrict ftyQVKWhXLNSPOf7zkmdFQqxMcFaNmuV9zx48oLz2b2A9CDb0y5RrIKeEsOaI7j

-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

-- Started on 2026-12-27 19:17:34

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

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- TOC entry 224 (class 1259 OID 16582)
-- Name: marriages; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.marriages (
    id bigint NOT NULL,
    person1_id bigint NOT NULL,
    person2_id bigint NOT NULL,
    status text DEFAULT 'married'::text NOT NULL,
    start_date date,
    end_date date,
    CONSTRAINT marriages_check CHECK ((person1_id < person2_id)),
    CONSTRAINT marriages_status_check CHECK ((status = ANY (ARRAY['married'::text, 'divorced'::text, 'widowed'::text, 'partners'::text])))
);


--
-- TOC entry 223 (class 1259 OID 16581)
-- Name: marriages_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.marriages ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.marriages_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 228 (class 1259 OID 32936)
-- Name: media; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.media (
    id_media integer NOT NULL,
    person_id integer NOT NULL,
    type_media character varying(10) NOT NULL,
    title character varying(255),
    file_path character varying(500) NOT NULL,
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT media_type_media_check CHECK (((type_media)::text = ANY ((ARRAY['photo'::character varying, 'audio'::character varying, 'video'::character varying])::text[])))
);


--
-- TOC entry 227 (class 1259 OID 32935)
-- Name: media_id_media_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.media ALTER COLUMN id_media ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.media_id_media_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 222 (class 1259 OID 16552)
-- Name: parent_child; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.parent_child (
    id bigint NOT NULL,
    parent_id bigint NOT NULL,
    child_id bigint NOT NULL,
    parent_role text DEFAULT 'unknown'::text NOT NULL,
    relation text DEFAULT 'biological'::text NOT NULL,
    CONSTRAINT parent_child_check CHECK ((parent_id <> child_id)),
    CONSTRAINT parent_child_parent_role_check CHECK ((parent_role = ANY (ARRAY['father'::text, 'mother'::text, 'unknown'::text]))),
    CONSTRAINT parent_child_relation_check CHECK ((relation = ANY (ARRAY['biological'::text, 'adoptive'::text, 'foster'::text, 'step'::text])))
);


--
-- TOC entry 221 (class 1259 OID 16551)
-- Name: parent_child_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.parent_child ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.parent_child_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 226 (class 1259 OID 24720)
-- Name: person_memories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.person_memories (
    id bigint NOT NULL,
    person_id bigint NOT NULL,
    memory_text text NOT NULL,
    author_name text,
    memory_date date,
    created_at timestamp with time zone DEFAULT now()
);


--
-- TOC entry 225 (class 1259 OID 24719)
-- Name: person_memories_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.person_memories ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.person_memories_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 220 (class 1259 OID 16529)
-- Name: persons; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.persons (
    id bigint NOT NULL,
    first_name text,
    middle_name text,
    last_name text,
    maiden_name text,
    gender text DEFAULT 'U'::text NOT NULL,
    birth_date date,
    birth_date_approx boolean DEFAULT false NOT NULL,
    birth_place text,
    death_date date,
    death_date_approx boolean DEFAULT false NOT NULL,
    death_place text,
    biography text,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT persons_gender_check CHECK ((gender = ANY (ARRAY['M'::text, 'F'::text, 'U'::text])))
);


--
-- TOC entry 219 (class 1259 OID 16528)
-- Name: persons_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

ALTER TABLE public.persons ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.persons_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- TOC entry 230 (class 1259 OID 32956)
-- Name: users; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.users (
    id integer NOT NULL,
    login character varying(64) NOT NULL,
    email character varying(255),
    full_name character varying(120),
    password_hash text NOT NULL,
    user_role character varying(20) DEFAULT 'user'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- TOC entry 229 (class 1259 OID 32955)
-- Name: users_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.users_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- TOC entry 5054 (class 0 OID 0)
-- Dependencies: 229
-- Name: users_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.users_id_seq OWNED BY public.users.id;


--
-- TOC entry 4861 (class 2604 OID 32959)
-- Name: users id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users ALTER COLUMN id SET DEFAULT nextval('public.users_id_seq'::regclass);


--
-- TOC entry 4884 (class 2606 OID 16595)
-- Name: marriages marriages_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.marriages
    ADD CONSTRAINT marriages_pkey PRIMARY KEY (id);


--
-- TOC entry 4889 (class 2606 OID 32948)
-- Name: media media_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.media
    ADD CONSTRAINT media_pkey PRIMARY KEY (id_media);


--
-- TOC entry 4878 (class 2606 OID 16570)
-- Name: parent_child parent_child_parent_id_child_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.parent_child
    ADD CONSTRAINT parent_child_parent_id_child_id_key UNIQUE (parent_id, child_id);


--
-- TOC entry 4880 (class 2606 OID 16568)
-- Name: parent_child parent_child_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.parent_child
    ADD CONSTRAINT parent_child_pkey PRIMARY KEY (id);


--
-- TOC entry 4886 (class 2606 OID 24730)
-- Name: person_memories person_memories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.person_memories
    ADD CONSTRAINT person_memories_pkey PRIMARY KEY (id);


--
-- TOC entry 4876 (class 2606 OID 16547)
-- Name: persons persons_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.persons
    ADD CONSTRAINT persons_pkey PRIMARY KEY (id);


--
-- TOC entry 4891 (class 2606 OID 32976)
-- Name: users users_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);


--
-- TOC entry 4893 (class 2606 OID 32974)
-- Name: users users_login_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_login_key UNIQUE (login);


--
-- TOC entry 4895 (class 2606 OID 32972)
-- Name: users users_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (id);


--
-- TOC entry 4881 (class 1259 OID 16606)
-- Name: idx_marriages_p1; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_marriages_p1 ON public.marriages USING btree (person1_id);


--
-- TOC entry 4882 (class 1259 OID 16607)
-- Name: idx_marriages_p2; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_marriages_p2 ON public.marriages USING btree (person2_id);


--
-- TOC entry 4887 (class 1259 OID 32954)
-- Name: idx_media_person_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_media_person_type ON public.media USING btree (person_id, type_media);


--
-- TOC entry 4872 (class 1259 OID 16550)
-- Name: idx_persons_birth_date; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_persons_birth_date ON public.persons USING btree (birth_date);


--
-- TOC entry 4873 (class 1259 OID 16548)
-- Name: idx_persons_last_name; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_persons_last_name ON public.persons USING btree (last_name);


--
-- TOC entry 4874 (class 1259 OID 16549)
-- Name: idx_persons_maiden; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_persons_maiden ON public.persons USING btree (maiden_name);


--
-- TOC entry 4898 (class 2606 OID 16596)
-- Name: marriages marriages_person1_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.marriages
    ADD CONSTRAINT marriages_person1_id_fkey FOREIGN KEY (person1_id) REFERENCES public.persons(id) ON DELETE CASCADE;


--
-- TOC entry 4899 (class 2606 OID 16601)
-- Name: marriages marriages_person2_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.marriages
    ADD CONSTRAINT marriages_person2_id_fkey FOREIGN KEY (person2_id) REFERENCES public.persons(id) ON DELETE CASCADE;


--
-- TOC entry 4901 (class 2606 OID 32949)
-- Name: media media_person_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.media
    ADD CONSTRAINT media_person_id_fkey FOREIGN KEY (person_id) REFERENCES public.persons(id) ON DELETE CASCADE;


--
-- TOC entry 4896 (class 2606 OID 16576)
-- Name: parent_child parent_child_child_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.parent_child
    ADD CONSTRAINT parent_child_child_id_fkey FOREIGN KEY (child_id) REFERENCES public.persons(id) ON DELETE CASCADE;


--
-- TOC entry 4897 (class 2606 OID 16571)
-- Name: parent_child parent_child_parent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.parent_child
    ADD CONSTRAINT parent_child_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES public.persons(id) ON DELETE CASCADE;


--
-- TOC entry 4900 (class 2606 OID 24731)
-- Name: person_memories person_memories_person_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.person_memories
    ADD CONSTRAINT person_memories_person_id_fkey FOREIGN KEY (person_id) REFERENCES public.persons(id) ON DELETE CASCADE;


-- Completed on 2026-12-27 19:17:35

--
-- PostgreSQL database dump complete
--

\unrestrict ftyQVKWhXLNSPOf7zkmdFQqxMcFaNmuV9zx48oLz2b2A9CDb0y5RrIKeEsOaI7j

