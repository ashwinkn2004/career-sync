from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

DATABASE_URL = "mysql+pymysql://4AnwZ3aWZvRdf9g.root:C9xApkFDPF10Zoi4@gateway01.ap-southeast-1.prod.aws.tidbcloud.com:4000/resumeiq"

engine = create_engine(
    DATABASE_URL,
    pool_pre_ping=True,
    connect_args={
        "ssl":{
            "ssl":True
        }
    }
)

SessionLocal = sessionmaker(bind=engine)
Base = declarative_base()