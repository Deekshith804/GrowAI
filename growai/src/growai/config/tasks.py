import yaml
from crewai import Task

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


def load_yaml(path):
    with open(path, "r") as f:
        return yaml.safe_load(f)


config = load_yaml("src/growai/config/tasks.yaml")


def create_task(name, agent):
    cfg = config[name]
    return Task(
        description=cfg["description"],
        expected_output=cfg["expected_output"],
        agent=agent
    )


ingestion_task = create_task("ingestion_task", ingestion_agent)
validation_task = create_task("validation_task", validation_agent)
feature_engineering_task = create_task("feature_engineering_task", feature_engineering_agent)
eda_task = create_task("eda_task", eda_agent)
insight_task = create_task("insight_task", insight_agent)
prediction_task = create_task("prediction_task", prediction_agent)
finance_task = create_task("finance_task", finance_agent)
portfolio_task = create_task("portfolio_task", portfolio_agent)
decision_task = create_task("decision_task", decision_agent)
trust_task = create_task("trust_task", trust_agent)
meta_task = create_task("meta_task", meta_agent)