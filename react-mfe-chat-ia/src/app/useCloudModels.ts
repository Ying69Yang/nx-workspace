import { useState, useEffect } from 'react';
import {
  CLOUD_MODELS,
  loadCloudApiKeys,
  saveCloudApiKeys,
  type CloudApiKeys,
  type CloudModelOption,
  type CloudProviderId,
} from './cloudModels.model';

export interface UseCloudModelsProps {
  onModelChange?: (model: CloudModelOption) => void;
  onApiKeyChange?: (apiKey: string) => void;
}

export const useCloudModels = ({
  onModelChange,
  onApiKeyChange,
}: UseCloudModelsProps = {}) => {
  const [cloudModel, setCloudModel] = useState<string>(CLOUD_MODELS[0].id);
  const [cloudApiKeys, setCloudApiKeys] = useState<CloudApiKeys>(() => loadCloudApiKeys());
  const [showSettings, setShowSettings] = useState<boolean>(false);

  const currentCloudModelObj =
    CLOUD_MODELS.find((m) => m.id === cloudModel) || CLOUD_MODELS[0];

  const activeApiKey = cloudApiKeys[currentCloudModelObj.provider] || '';

  useEffect(() => {
    onModelChange?.(currentCloudModelObj);
  }, [currentCloudModelObj, onModelChange]);

  useEffect(() => {
    onApiKeyChange?.(activeApiKey);
  }, [activeApiKey, onApiKeyChange]);

  const handleSelectModel = (modelId: string) => {
    setCloudModel(modelId);
  };

  const handleSaveApiKey = (provider: CloudProviderId, key: string) => {
    setCloudApiKeys((prev) => {
      const next = { ...prev, [provider]: key };
      saveCloudApiKeys(next);
      return next;
    });
  };

  return {
    cloudModel,
    cloudApiKeys,
    activeApiKey,
    showSettings,
    setShowSettings,
    currentCloudModelObj,
    handleSelectModel,
    handleSaveApiKey,
  };
};
