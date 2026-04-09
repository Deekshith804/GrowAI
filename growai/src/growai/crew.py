import os

from crewai import Crew, Process

# correct path based on src/growai/config
from growai.config.agents import (
    ingestion_agent,
    validation_agent,
    feature_engineering_agent,
    eda_agent,
    insight_agent,
    prediction_agent,
    finance_agent,
    portfolio_agent,
    decision_agent,
    trust_agent,
    meta_agent
)

from growai.config.tasks import (
    ingestion_task,
    validation_task,
    feature_engineering_task,
    eda_task,
    insight_task,
    prediction_task,
    finance_task,
    portfolio_task,
    decision_task,
    trust_task,
    meta_task
)


def create_crew():
    mode = os.getenv("GROWAI_EXECUTION_MODE", "deterministic").lower().strip()
    if mode == "deterministic":
        raise RuntimeError(
            "CrewAI execution is disabled in deterministic mode. "
            "Use growai.pipeline.deterministic.run_deterministic_pipeline() "
            "or set GROWAI_EXECUTION_MODE=crewai explicitly."
        )
    return Crew(
        agents=[
            ingestion_agent,
            validation_agent,
            feature_engineering_agent,
            eda_agent,
            insight_agent,
            prediction_agent,
            finance_agent,
            portfolio_agent,
            decision_agent,
            trust_agent,
            meta_agent
        ],
        tasks=[
            ingestion_task,
            validation_task,
            feature_engineering_task,
            eda_task,
            insight_task,
            prediction_task,
            finance_task,
            portfolio_task,
            decision_task,
            trust_task,
            meta_task
        ],
        process=Process.sequential,
        verbose=False
    )