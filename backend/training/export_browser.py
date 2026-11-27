"""Export the existing fitted forest, without retraining, for browser inference."""
import json
from dataclasses import asdict
from pathlib import Path
from app.model_service import ModelService
from app.config import NUMERIC_FEATURES, PLATFORMS, TIERS, SEVERITY_KEYS, DISCLAIMER, HIGHER_IS_WORSE
import numpy as np
from app.preprocessing import to_feature_frame
s=ModelService.load()
p=s.pipeline
forest=p.named_steps['model']
enc=p.named_steps['preprocess'].named_transformers_['categorical'].named_steps['onehot']
classes=list(forest.classes_)
trees=[]
for est in forest.estimators_:
 t=est.tree_; v=t.value[:,0,:]; v=v/v.sum(axis=1,keepdims=True)
 trees.append([t.children_left.tolist(),t.children_right.tolist(),t.feature.tolist(),t.threshold.tolist(),v[:,[classes.index(x) for x in TIERS]].tolist()])
info={k:s.metrics[k] for k in ['model','n_train','n_test','test','per_class','confusion_matrix','feature_importance','features','excluded_features','leakage_check','hyperparameters']}
info.update(dataset={k:s.reference[k] for k in ['n_records','tier_distribution']},tiers=TIERS,platforms=PLATFORMS,bounds={f.name:asdict(f) for f in NUMERIC_FEATURES})
out=dict(trees=trees,features=[asdict(f) for f in NUMERIC_FEATURES],categories=enc.categories_[0].tolist(),tiers=TIERS,keys=SEVERITY_KEYS,reference=s.reference['features'],info=info,disclaimer=DISCLAIMER,direction=HIGHER_IS_WORSE)
path=Path(__file__).resolve().parents[2]/'frontend/public/forest.json'; path.parent.mkdir(exist_ok=True); path.write_text(json.dumps(out,separators=(',',':'),allow_nan=False),encoding='utf8')
# Compare the exported tree traversal against the original fitted pipeline on dataset rows.
import pandas as pd
from app.config import DATA_PATH, FEATURE_COLUMNS
rows=pd.read_csv(DATA_PATH)[FEATURE_COLUMNS].dropna().sample(100,random_state=42).to_dict('records')
expected=s._proba(to_feature_frame(rows))
for row, target in zip(rows,expected):
 x=np.asarray([row[f.name] for f in NUMERIC_FEATURES]+[int(row['primary_platform']==c) for c in out['categories']],dtype=np.float32)
 result=np.zeros(4)
 for l,r,f,t,v in trees:
  i=0
  while l[i]!=-1: i=l[i] if float(x[f[i]])<=t[i] else r[i]
  result+=v[i]
 np.testing.assert_allclose(result/len(trees),target,atol=1e-10)
print('Exported forest; 100 prediction probability checks passed:',path)
