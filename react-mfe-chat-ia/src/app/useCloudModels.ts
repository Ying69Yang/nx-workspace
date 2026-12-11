import { useState, useEffect } from 'react';
import {
  CLOUD_MODELS,
  loadCloudApiKey,
  saveCloudApiKey,
  type CloudModelOption,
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
  const [cloudApiKey, setCloudApiKey] = useState<string>(() => loadCloudApiKey());
  const [showSettings, setShowSettings] = useState<boolean>(false);

  const currentCloudModelObj =
    CLOUD_MODELS.find((m) => m.id === cloudModel) || CLOUD_MODELS[0];

  useEffect(() => {
    onModelChange?.(currentCloudModelObj);
  }, [currentCloudModelObj, onModelChange]);

  useEffect(() => {
    onApiKeyChange?.(cloudApiKey);
  }, [cloudApiKey, onApiKeyChange]);

  const handleSelectModel = (modelId: string) => {
    setCloudModel(modelId);
  };

  const handleSaveApiKey = (key: string) => {
    setCloudApiKey(key);
    saveCloudApiKey(key);
  };

  return {
    cloudModel,
    cloudApiKey,
    showSettings,
    setShowSettings,
    currentCloudModelObj,
    handleSelectModel,
    handleSaveApiKey,
  };
};
