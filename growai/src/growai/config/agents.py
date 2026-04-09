import yaml
from crewai import Agent

from growai.tools.feature_tool import FeatureTool
from growai.tools.eda_tool import EDATool
from growai.tools.prediction_tool import PredictionTool
from growai.tools.finance_tool import FinanceTool
from growai.tools.portfolio_tool import PortfolioTool
from growai.tools.decision_tool import DecisionTool
from growai.tools.trust_tool import TrustTool
from growai.tools.meta_tool import MetaTool

from growai.tools.insight_tool import InsightTool



def load_yaml(path):
    with open(path, "r") as f:
        return yaml.safe_load(f)


config = load_yaml("src/growai/config/agents.yaml")


def create_agent(name):
    cfg = config[name]
    return Agent(
        role=cfg["role"],
        goal=cfg["goal"],
        backstory=cfg["backstory"],
        allow_delegation=cfg["allow_delegation"],
        llm=None,
        verbose=cfg["verbose"],
        
    )
cfg = config["feature_engineering_agent"]

feature_engineering_agent = Agent(
    role=cfg["role"],
    goal=cfg["goal"],
    backstory=cfg["backstory"],
    allow_delegation=cfg["allow_delegation"],
    verbose=cfg["verbose"],
    llm=None,
    tools=[FeatureTool()]
)


cfg = config["eda_agent"]

eda_agent = Agent(
    role=cfg["role"],
    goal=cfg["goal"],
    backstory=cfg["backstory"],
    llm=None,
    allow_delegation=cfg["allow_delegation"],
    verbose=cfg["verbose"],
    tools=[EDATool()]
)


cfg = config["prediction_agent"]

prediction_agent = Agent(
    role=cfg["role"],
    goal=cfg["goal"],
    llm=None,
    backstory=cfg["backstory"],
    allow_delegation=cfg["allow_delegation"],
    verbose=cfg["verbose"],
    tools=[PredictionTool()]
)

cfg = config["finance_agent"]

finance_agent = Agent(
    role=cfg["role"],
    goal=cfg["goal"],
    llm=None,
    backstory=cfg["backstory"],
    allow_delegation=cfg["allow_delegation"],
    verbose=cfg["verbose"],
    tools=[FinanceTool()]
)

cfg = config["portfolio_agent"]

portfolio_agent = Agent(
    role=cfg["role"],
    goal=cfg["goal"],
    backstory=cfg["backstory"],
    allow_delegation=cfg["allow_delegation"],
    verbose=cfg["verbose"],
    llm=None,
    tools=[PortfolioTool()]
)

cfg = config["decision_agent"]

decision_agent = Agent(
    role=cfg["role"],
    goal=cfg["goal"],
    backstory=cfg["backstory"],
    allow_delegation=cfg["allow_delegation"],
    verbose=cfg["verbose"],
    llm=None,
    tools=[DecisionTool()]
)

cfg = config["trust_agent"]

trust_agent = Agent(
    role=cfg["role"],
    goal=cfg["goal"],
    backstory=cfg["backstory"],
    allow_delegation=cfg["allow_delegation"],
    verbose=cfg["verbose"],
    llm=None,
    tools=[TrustTool()]
)

cfg = config["meta_agent"]

meta_agent = Agent(
    role=cfg["role"],
    goal=cfg["goal"],
    backstory=cfg["backstory"],
    allow_delegation=cfg["allow_delegation"],
    verbose=cfg["verbose"],
    llm=None,
    tools=[MetaTool()]
)

cfg = config["insight_agent"]

insight_agent = Agent(
    role=cfg["role"],
    goal=cfg["goal"],
    backstory=cfg["backstory"],
    allow_delegation=cfg["allow_delegation"],
    verbose=cfg["verbose"],
    llm=None,
    tools=[InsightTool()]
)


ingestion_agent = create_agent("ingestion_agent")
validation_agent = create_agent("validation_agent")