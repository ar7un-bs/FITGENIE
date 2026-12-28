BEGIN;
SET LOCAL search_path = public;
CREATE ROLE fit_api LOGIN NOSUPERUSER NOBYPASSRLS;
CREATE ROLE fit_worker LOGIN NOSUPERUSER NOBYPASSRLS;
GRANT USAGE ON SCHEMA public TO fit_api, fit_worker;


CREATE TABLE exercises (
	id VARCHAR(36) NOT NULL, 
	name VARCHAR(160) NOT NULL, 
	difficulty VARCHAR(24) NOT NULL, 
	required_equipment JSONB NOT NULL, 
	muscle_group VARCHAR(64) NOT NULL, 
	instructions TEXT NOT NULL, 
	substitutions JSONB NOT NULL, 
	pose_rule_id VARCHAR(64), 
	PRIMARY KEY (id)
)

 ;
CREATE INDEX ix_exercises_name ON exercises (name) ;
REVOKE ALL ON exercises FROM public, anon, authenticated; ALTER TABLE exercises ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT ON exercises TO fit_api; CREATE POLICY catalogue ON exercises TO fit_api USING(true) WITH CHECK(true);

CREATE TABLE foods (
	id VARCHAR(36) NOT NULL, 
	name VARCHAR(160) NOT NULL, 
	source VARCHAR(32) NOT NULL, 
	reference_grams FLOAT NOT NULL, 
	calories_per_ref FLOAT NOT NULL, 
	protein_g FLOAT NOT NULL, 
	carbs_g FLOAT NOT NULL, 
	fats_g FLOAT NOT NULL, 
	diet_tags JSONB NOT NULL, 
	allergen_tags JSONB NOT NULL, 
	meal_types JSONB NOT NULL, 
	PRIMARY KEY (id)
)

 ;
CREATE INDEX ix_foods_name ON foods (name) ;
REVOKE ALL ON foods FROM public, anon, authenticated; ALTER TABLE foods ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT ON foods TO fit_api; CREATE POLICY catalogue ON foods TO fit_api USING(true) WITH CHECK(true);

CREATE TABLE users (
	id VARCHAR(36) NOT NULL, 
	email VARCHAR(320) NOT NULL, 
	full_name VARCHAR(120) NOT NULL, 
	status VARCHAR(32) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id)
)

 ;
CREATE INDEX ix_users_email ON users (email) ;
REVOKE ALL ON users FROM public, anon, authenticated; ALTER TABLE users ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT,UPDATE,DELETE ON users TO fit_api; CREATE POLICY owned ON users TO fit_api USING (id = nullif(current_setting('fit.uid',true),'')) WITH CHECK (id = nullif(current_setting('fit.uid',true),''));

CREATE TABLE habit_logs (
	id VARCHAR(36) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	kind VARCHAR(16) NOT NULL, 
	value FLOAT NOT NULL, 
	unit VARCHAR(16) NOT NULL, 
	occurred_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	local_date DATE NOT NULL, 
	request_id VARCHAR(64) NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT uq_habit_user_request UNIQUE (user_id, request_id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
)

 ;
CREATE INDEX ix_habit_user_date ON habit_logs (user_id, local_date) ;
REVOKE ALL ON habit_logs FROM public, anon, authenticated; ALTER TABLE habit_logs ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT,UPDATE,DELETE ON habit_logs TO fit_api; CREATE POLICY owned ON habit_logs TO fit_api USING (user_id = nullif(current_setting('fit.uid',true),'')) WITH CHECK (user_id = nullif(current_setting('fit.uid',true),''));

CREATE TABLE meal_logs (
	id VARCHAR(36) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	log_date DATE NOT NULL, 
	meal_type VARCHAR(24) NOT NULL, 
	request_id VARCHAR(64) NOT NULL, 
	total_calories FLOAT NOT NULL, 
	macros JSONB NOT NULL, 
	confirmed BOOLEAN NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT uq_meal_user_request UNIQUE (user_id, request_id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
)

 ;
CREATE INDEX ix_meal_user_date ON meal_logs (user_id, log_date) ;
REVOKE ALL ON meal_logs FROM public, anon, authenticated; ALTER TABLE meal_logs ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT,UPDATE,DELETE ON meal_logs TO fit_api; CREATE POLICY owned ON meal_logs TO fit_api USING (user_id = nullif(current_setting('fit.uid',true),'')) WITH CHECK (user_id = nullif(current_setting('fit.uid',true),''));

CREATE TABLE media_assets (
	id VARCHAR(36) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	kind VARCHAR(24) NOT NULL, 
	object_key VARCHAR(255) NOT NULL, 
	content_type VARCHAR(64) NOT NULL, 
	expires_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	deleted_at TIMESTAMP WITH TIME ZONE, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
)

 ;
CREATE INDEX ix_media_assets_user_id ON media_assets (user_id) ;
REVOKE ALL ON media_assets FROM public, anon, authenticated; ALTER TABLE media_assets ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT,UPDATE,DELETE ON media_assets TO fit_api; CREATE POLICY owned ON media_assets TO fit_api USING (user_id = nullif(current_setting('fit.uid',true),'')) WITH CHECK (user_id = nullif(current_setting('fit.uid',true),''));
GRANT SELECT,UPDATE ON media_assets TO fit_worker; CREATE POLICY processing ON media_assets TO fit_worker USING(true) WITH CHECK(true);

CREATE TABLE metric_snapshots (
	id VARCHAR(36) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	recorded_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	bmi FLOAT, 
	bmr FLOAT, 
	tdee FLOAT, 
	daily_calorie_target INTEGER, 
	macro_targets JSONB NOT NULL, 
	water_target_ml INTEGER NOT NULL, 
	sleep_target_hours FLOAT NOT NULL, 
	rule_version VARCHAR(32) NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
)

 ;
CREATE INDEX ix_metric_snapshots_user_id ON metric_snapshots (user_id) ;
REVOKE ALL ON metric_snapshots FROM public, anon, authenticated; ALTER TABLE metric_snapshots ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT,UPDATE,DELETE ON metric_snapshots TO fit_api; CREATE POLICY owned ON metric_snapshots TO fit_api USING (user_id = nullif(current_setting('fit.uid',true),'')) WITH CHECK (user_id = nullif(current_setting('fit.uid',true),''));

CREATE TABLE user_profiles (
	user_id VARCHAR(36) NOT NULL, 
	age INTEGER NOT NULL, 
	gender VARCHAR(24) NOT NULL, 
	height_cm FLOAT NOT NULL, 
	weight_kg FLOAT NOT NULL, 
	activity_level VARCHAR(32) NOT NULL, 
	goal_type VARCHAR(32) NOT NULL, 
	workout_level VARCHAR(24) NOT NULL, 
	dietary_prefs JSONB NOT NULL, 
	restrictions JSONB NOT NULL, 
	equipment JSONB NOT NULL, 
	available_days INTEGER NOT NULL, 
	timezone VARCHAR(64) NOT NULL, 
	unit_preference VARCHAR(16) NOT NULL, 
	consent_version VARCHAR(32) NOT NULL, 
	ai_consent BOOLEAN NOT NULL, 
	is_eligible BOOLEAN NOT NULL, 
	safety_flags JSONB NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (user_id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE
)

 ;
REVOKE ALL ON user_profiles FROM public, anon, authenticated; ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT,UPDATE,DELETE ON user_profiles TO fit_api; CREATE POLICY owned ON user_profiles TO fit_api USING (user_id = nullif(current_setting('fit.uid',true),'')) WITH CHECK (user_id = nullif(current_setting('fit.uid',true),''));

CREATE TABLE analysis_jobs (
	id VARCHAR(36) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	asset_id VARCHAR(36) NOT NULL, 
	kind VARCHAR(24) NOT NULL, 
	exercise_name VARCHAR(64), 
	status VARCHAR(24) NOT NULL, 
	attempts INTEGER NOT NULL, 
	result_json JSONB, 
	error_code VARCHAR(64), 
	error_message TEXT, 
	model_rule_version VARCHAR(64) NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE, 
	FOREIGN KEY(asset_id) REFERENCES media_assets (id) ON DELETE CASCADE
)

 ;
CREATE INDEX ix_analysis_jobs_user_id ON analysis_jobs (user_id) ;
CREATE INDEX ix_analysis_jobs_status ON analysis_jobs (status) ;
CREATE INDEX ix_analysis_jobs_asset_id ON analysis_jobs (asset_id) ;
REVOKE ALL ON analysis_jobs FROM public, anon, authenticated; ALTER TABLE analysis_jobs ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT,UPDATE,DELETE ON analysis_jobs TO fit_api; CREATE POLICY owned ON analysis_jobs TO fit_api USING (user_id = nullif(current_setting('fit.uid',true),'')) WITH CHECK (user_id = nullif(current_setting('fit.uid',true),''));
GRANT SELECT,UPDATE ON analysis_jobs TO fit_worker; CREATE POLICY processing ON analysis_jobs TO fit_worker USING(true) WITH CHECK(true);

CREATE TABLE meal_items (
	id VARCHAR(36) NOT NULL, 
	meal_id VARCHAR(36) NOT NULL, 
	food_id VARCHAR(36), 
	name VARCHAR(160) NOT NULL, 
	amount FLOAT NOT NULL, 
	unit VARCHAR(24) NOT NULL, 
	calories FLOAT NOT NULL, 
	protein_g FLOAT NOT NULL, 
	carbs_g FLOAT NOT NULL, 
	fats_g FLOAT NOT NULL, 
	source VARCHAR(32) NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(meal_id) REFERENCES meal_logs (id) ON DELETE CASCADE, 
	FOREIGN KEY(food_id) REFERENCES foods (id) ON DELETE SET NULL
)

 ;
CREATE INDEX ix_meal_items_meal_id ON meal_items (meal_id) ;
REVOKE ALL ON meal_items FROM public, anon, authenticated; ALTER TABLE meal_items ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT,UPDATE,DELETE ON meal_items TO fit_api; CREATE POLICY owned ON meal_items TO fit_api USING (meal_id in (select id from meal_logs where user_id = nullif(current_setting('fit.uid',true),''))) WITH CHECK (meal_id in (select id from meal_logs where user_id = nullif(current_setting('fit.uid',true),'')));

CREATE TABLE recommendations (
	id VARCHAR(36) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	metric_snapshot_id VARCHAR(36), 
	version INTEGER NOT NULL, 
	status VARCHAR(24) NOT NULL, 
	effective_from DATE, 
	plan_json JSONB NOT NULL, 
	explanation TEXT NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE, 
	FOREIGN KEY(metric_snapshot_id) REFERENCES metric_snapshots (id) ON DELETE SET NULL
)

 ;
CREATE INDEX ix_recommendations_status ON recommendations (status) ;
CREATE INDEX ix_recommendations_user_id ON recommendations (user_id) ;
REVOKE ALL ON recommendations FROM public, anon, authenticated; ALTER TABLE recommendations ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT,UPDATE,DELETE ON recommendations TO fit_api; CREATE POLICY owned ON recommendations TO fit_api USING (user_id = nullif(current_setting('fit.uid',true),'')) WITH CHECK (user_id = nullif(current_setting('fit.uid',true),''));

CREATE TABLE weekly_reviews (
	id VARCHAR(36) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	window_start DATE NOT NULL, 
	window_end DATE NOT NULL, 
	source_plan_id VARCHAR(36), 
	proposed_plan_id VARCHAR(36), 
	coverage_json JSONB NOT NULL, 
	decision VARCHAR(24) NOT NULL, 
	explanation TEXT NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT uq_review_user_window UNIQUE (user_id, window_start, window_end), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE, 
	FOREIGN KEY(source_plan_id) REFERENCES recommendations (id) ON DELETE SET NULL, 
	FOREIGN KEY(proposed_plan_id) REFERENCES recommendations (id) ON DELETE SET NULL
)

 ;
CREATE INDEX ix_weekly_reviews_user_id ON weekly_reviews (user_id) ;
REVOKE ALL ON weekly_reviews FROM public, anon, authenticated; ALTER TABLE weekly_reviews ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT,UPDATE,DELETE ON weekly_reviews TO fit_api; CREATE POLICY owned ON weekly_reviews TO fit_api USING (user_id = nullif(current_setting('fit.uid',true),'')) WITH CHECK (user_id = nullif(current_setting('fit.uid',true),''));

CREATE TABLE workout_sessions (
	id VARCHAR(36) NOT NULL, 
	user_id VARCHAR(36) NOT NULL, 
	plan_id VARCHAR(36), 
	log_date DATE NOT NULL, 
	status VARCHAR(24) NOT NULL, 
	request_id VARCHAR(64) NOT NULL, 
	notes TEXT NOT NULL, 
	created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
	PRIMARY KEY (id), 
	CONSTRAINT uq_workout_user_request UNIQUE (user_id, request_id), 
	FOREIGN KEY(user_id) REFERENCES users (id) ON DELETE CASCADE, 
	FOREIGN KEY(plan_id) REFERENCES recommendations (id) ON DELETE SET NULL
)

 ;
CREATE INDEX ix_workout_user_date ON workout_sessions (user_id, log_date) ;
REVOKE ALL ON workout_sessions FROM public, anon, authenticated; ALTER TABLE workout_sessions ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT,UPDATE,DELETE ON workout_sessions TO fit_api; CREATE POLICY owned ON workout_sessions TO fit_api USING (user_id = nullif(current_setting('fit.uid',true),'')) WITH CHECK (user_id = nullif(current_setting('fit.uid',true),''));

CREATE TABLE workout_sets (
	id VARCHAR(36) NOT NULL, 
	session_id VARCHAR(36) NOT NULL, 
	exercise_id VARCHAR(36), 
	exercise_name VARCHAR(160) NOT NULL, 
	set_number INTEGER NOT NULL, 
	reps INTEGER, 
	duration_sec INTEGER, 
	effort INTEGER, 
	skipped BOOLEAN NOT NULL, 
	PRIMARY KEY (id), 
	FOREIGN KEY(session_id) REFERENCES workout_sessions (id) ON DELETE CASCADE, 
	FOREIGN KEY(exercise_id) REFERENCES exercises (id) ON DELETE SET NULL
)

 ;
CREATE INDEX ix_workout_sets_session_id ON workout_sets (session_id) ;
REVOKE ALL ON workout_sets FROM public, anon, authenticated; ALTER TABLE workout_sets ENABLE ROW LEVEL SECURITY;
GRANT SELECT,INSERT,UPDATE,DELETE ON workout_sets TO fit_api; CREATE POLICY owned ON workout_sets TO fit_api USING (session_id in (select id from workout_sessions where user_id = nullif(current_setting('fit.uid',true),''))) WITH CHECK (session_id in (select id from workout_sessions where user_id = nullif(current_setting('fit.uid',true),'')));
COMMIT;
