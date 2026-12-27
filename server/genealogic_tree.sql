--
-- PostgreSQL database dump
--

\restrict aPjOPr4lWbfmpKLLGT1Bel6Rm2Ei8JNXpctRlLAPbeWDf88DncuP2OgwkJVXkv9

-- Dumped from database version 18.1
-- Dumped by pg_dump version 18.1

-- Started on 2026-09-13 12:16:47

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
-- Name: marriages; Type: TABLE; Schema: public; Owner: postgres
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


ALTER TABLE public.marriages OWNER TO postgres;

--
-- TOC entry 223 (class 1259 OID 16581)
-- Name: marriages_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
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
-- TOC entry 222 (class 1259 OID 16552)
-- Name: parent_child; Type: TABLE; Schema: public; Owner: postgres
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


ALTER TABLE public.parent_child OWNER TO postgres;

--
-- TOC entry 221 (class 1259 OID 16551)
-- Name: parent_child_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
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
-- TOC entry 220 (class 1259 OID 16529)
-- Name: persons; Type: TABLE; Schema: public; Owner: postgres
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


ALTER TABLE public.persons OWNER TO postgres;

--
-- TOC entry 219 (class 1259 OID 16528)
-- Name: persons_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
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
-- TOC entry 5019 (class 0 OID 16582)
-- Dependencies: 224
-- Data for Name: marriages; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.marriages (id, person1_id, person2_id, status, start_date, end_date) FROM stdin;
1	1	2	married	1953-06-12	\N
2	3	4	married	1953-09-01	\N
3	5	6	married	1982-04-10	\N
\.


--
-- TOC entry 5017 (class 0 OID 16552)
-- Dependencies: 222
-- Data for Name: parent_child; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.parent_child (id, parent_id, child_id, parent_role, relation) FROM stdin;
1	1	5	father	biological
2	2	5	mother	biological
3	1	7	father	biological
4	2	7	mother	biological
5	3	6	father	biological
6	4	6	mother	biological
7	5	8	father	biological
8	6	8	mother	biological
9	5	9	father	biological
10	6	9	mother	biological
\.


--
-- TOC entry 5015 (class 0 OID 16529)
-- Dependencies: 220
-- Data for Name: persons; Type: TABLE DATA; Schema: public; Owner: postgres
--

COPY public.persons (id, first_name, middle_name, last_name, maiden_name, gender, birth_date, birth_date_approx, birth_place, death_date, death_date_approx, death_place, biography, notes, created_at, updated_at) FROM stdin;
1	Иван	Петрович	Иванов	\N	M	1930-03-15	f	с. Ключи, Пермская губ.	\N	f	\N	Работал агрономом.	\N	2026-09-13 11:21:57.698689+03	2026-09-13 11:21:57.698689+03
2	Мария	Сергеевна	Иванова	Кузнецова	F	1935-07-22	f	г. Пермь	2010-11-05	f	г. Пермь	Учительница младших классов.	\N	2026-09-13 11:21:57.698689+03	2026-09-13 11:21:57.698689+03
3	Пётр	Николаевич	Смирнов	\N	M	1928-01-10	f	г. Ленинград	1995-04-18	f	г. Пермь	Участник ВОВ.	\N	2026-09-13 11:21:57.698689+03	2026-09-13 11:21:57.698689+03
4	Анна	Ивановна	Смирнова	Петрова	F	1932-09-03	t	г. Пермь	2005-02-14	f	г. Пермь	Врач-терапевт.	\N	2026-09-13 11:21:57.698689+03	2026-09-13 11:21:57.698689+03
5	Сергей	Иванович	Иванов	\N	M	1955-05-20	f	г. Пермь	\N	f	\N	Инженер-механик.	\N	2026-09-13 11:21:57.698689+03	2026-09-13 11:21:57.698689+03
6	Елена	Петровна	Иванова	Смирнова	F	1958-12-01	f	г. Пермь	\N	f	\N	Преподаватель математики.	\N	2026-09-13 11:21:57.698689+03	2026-09-13 11:21:57.698689+03
7	Ольга	Ивановна	Петрова	\N	F	1960-08-14	f	г. Пермь	\N	f	\N	Сестра Сергея.	\N	2026-09-13 11:21:57.698689+03	2026-09-13 11:21:57.698689+03
8	Алексей	Сергеевич	Иванов	\N	M	1985-06-30	f	г. Пермь	\N	f	\N	Программист.	\N	2026-09-13 11:21:57.698689+03	2026-09-13 11:21:57.698689+03
9	Дмитрий	Сергеевич	Иванов	\N	M	1990-02-17	f	г. Пермь	\N	f	\N	Врач.	\N	2026-09-13 11:21:57.698689+03	2026-09-13 11:21:57.698689+03
10	Неизвестная	\N	\N	\N	U	\N	f	\N	\N	f	\N	Жена Петра Смирнова, данные не сохранились.	\N	2026-09-13 11:21:57.698689+03	2026-09-13 11:21:57.698689+03
\.


--
-- TOC entry 5025 (class 0 OID 0)
-- Dependencies: 223
-- Name: marriages_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.marriages_id_seq', 3, true);


--
-- TOC entry 5026 (class 0 OID 0)
-- Dependencies: 221
-- Name: parent_child_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.parent_child_id_seq', 10, true);


--
-- TOC entry 5027 (class 0 OID 0)
-- Dependencies: 219
-- Name: persons_id_seq; Type: SEQUENCE SET; Schema: public; Owner: postgres
--

SELECT pg_catalog.setval('public.persons_id_seq', 10, true);


--
-- TOC entry 4862 (class 2606 OID 16595)
-- Name: marriages marriages_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.marriages
    ADD CONSTRAINT marriages_pkey PRIMARY KEY (id);


--
-- TOC entry 4856 (class 2606 OID 16570)
-- Name: parent_child parent_child_parent_id_child_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.parent_child
    ADD CONSTRAINT parent_child_parent_id_child_id_key UNIQUE (parent_id, child_id);


--
-- TOC entry 4858 (class 2606 OID 16568)
-- Name: parent_child parent_child_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.parent_child
    ADD CONSTRAINT parent_child_pkey PRIMARY KEY (id);


--
-- TOC entry 4854 (class 2606 OID 16547)
-- Name: persons persons_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.persons
    ADD CONSTRAINT persons_pkey PRIMARY KEY (id);


--
-- TOC entry 4859 (class 1259 OID 16606)
-- Name: idx_marriages_p1; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_marriages_p1 ON public.marriages USING btree (person1_id);


--
-- TOC entry 4860 (class 1259 OID 16607)
-- Name: idx_marriages_p2; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_marriages_p2 ON public.marriages USING btree (person2_id);


--
-- TOC entry 4850 (class 1259 OID 16550)
-- Name: idx_persons_birth_date; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_persons_birth_date ON public.persons USING btree (birth_date);


--
-- TOC entry 4851 (class 1259 OID 16548)
-- Name: idx_persons_last_name; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_persons_last_name ON public.persons USING btree (last_name);


--
-- TOC entry 4852 (class 1259 OID 16549)
-- Name: idx_persons_maiden; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_persons_maiden ON public.persons USING btree (maiden_name);


--
-- TOC entry 4865 (class 2606 OID 16596)
-- Name: marriages marriages_person1_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.marriages
    ADD CONSTRAINT marriages_person1_id_fkey FOREIGN KEY (person1_id) REFERENCES public.persons(id) ON DELETE CASCADE;


--
-- TOC entry 4866 (class 2606 OID 16601)
-- Name: marriages marriages_person2_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.marriages
    ADD CONSTRAINT marriages_person2_id_fkey FOREIGN KEY (person2_id) REFERENCES public.persons(id) ON DELETE CASCADE;


--
-- TOC entry 4863 (class 2606 OID 16576)
-- Name: parent_child parent_child_child_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.parent_child
    ADD CONSTRAINT parent_child_child_id_fkey FOREIGN KEY (child_id) REFERENCES public.persons(id) ON DELETE CASCADE;


--
-- TOC entry 4864 (class 2606 OID 16571)
-- Name: parent_child parent_child_parent_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.parent_child
    ADD CONSTRAINT parent_child_parent_id_fkey FOREIGN KEY (parent_id) REFERENCES public.persons(id) ON DELETE CASCADE;


-- Completed on 2026-09-13 12:16:48

--
-- PostgreSQL database dump complete
--

\unrestrict aPjOPr4lWbfmpKLLGT1Bel6Rm2Ei8JNXpctRlLAPbeWDf88DncuP2OgwkJVXkv9

